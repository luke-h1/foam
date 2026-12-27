import AVFoundation
import ExpoModulesCore
import MediaPlayer
import UIKit
import WebKit

struct BackgroundAudioOptions: Record {
  @Field var title: String = "Stream"
  @Field var subtitle: String?
  @Field var artworkUrl: String?
  @Field var isLive: Bool = true
  @Field var containerTag: Int?
  @Field var isMuted: Bool = false
}

/// The page can fall back to muted playback, and iOS suspends an app that plays
/// no sound in the background. After Twitch's own pause, `video.play()` alone
/// waits for data that Twitch does not load, so the script presses its button.
private let keepPlayingScript = """
const deadline = Date.now() + 5000;
window.__foamKeepPlaying = true;

while (window.__foamKeepPlaying && Date.now() < deadline) {
  const video = document.querySelector('video');

  if (video && !video.ended && (video.paused || video.muted !== muted)) {
    const button = document.querySelector('[data-a-target="player-play-pause-button"]');
    video.muted = muted;

    if (button?.getAttribute('data-a-player-state') === 'paused') {
      button.click();
    } else {
      video.play().catch(() => {});
    }
  }

  await new Promise(resolve => setTimeout(resolve, 250));
}

const video = document.querySelector('video');
return !!video && !video.paused;
"""

public class BackgroundAudioModule: Module {
  private var commandTargets: [(MPRemoteCommand, Any)] = []
  private var artworkTask: URLSessionDataTask?
  private var artworkUrl: String?
  private var hasActivatedSession = false
  private var containerTag: Int?
  private var keepPlayingTimer: Timer?
  private var isStreamMuted = false
  private var backgroundTask = UIBackgroundTaskIdentifier.invalid
  private var sessionObservers: [NSObjectProtocol] = []
  private var isInterrupted = false

  public func definition() -> ModuleDefinition {
    Name("BackgroundAudio")

    Events("onRemoteCommand")

    Function("start") { (options: BackgroundAudioOptions) in
      DispatchQueue.main.async {
        self.start(options)
      }
    }
    AsyncFunction("setPlaying") { (playing: Bool) in
      self.setPlaying(playing)
    }.runOnQueue(.main)

    Function("stop") {
      DispatchQueue.main.async {
        self.stop()
      }
    }

    // A backgrounded app draws no frames, so a Fabric command such as
    // `injectJavaScript` can wait until the app is back. This runs the script
    // on the WKWebView itself.
    AsyncFunction("evaluateJavascript") { (containerTag: Int, script: String) -> Bool in
      guard let webView = self.findWebView(in: containerTag) else {
        return false
      }

      webView.evaluateJavaScript(script, completionHandler: nil)
      return true
    }.runOnQueue(.main)

    Function("setKeepMediaPlayingWhenHidden") { (enabled: Bool) in
      guard enabled else {
        DispatchQueue.main.async {
          self.deactivateSession()
        }
        return
      }

      try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
    }

    OnDestroy {
      DispatchQueue.main.async {
        self.stop()
        self.deactivateSession()
      }
    }
  }

  private func start(_ options: BackgroundAudioOptions) {
    let session = AVAudioSession.sharedInstance()
    try? session.setCategory(.playback, mode: .moviePlayback)

    if (try? session.setActive(true)) != nil {
      hasActivatedSession = true
    }

    containerTag = options.containerTag
    isStreamMuted = options.isMuted
    holdPlayback()
    registerRemoteCommands()
    observeSession()

    var info: [String: Any] = [
      MPMediaItemPropertyTitle: options.title,
      MPNowPlayingInfoPropertyIsLiveStream: options.isLive,
      MPNowPlayingInfoPropertyPlaybackRate: 1.0,
      MPNowPlayingInfoPropertyMediaType: MPNowPlayingInfoMediaType.video.rawValue
    ]

    if let subtitle = options.subtitle {
      info[MPMediaItemPropertyArtist] = subtitle
    }

    MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    loadArtwork(options.artworkUrl)
  }

  /// WebKit pauses the video when the app goes to the background, and suspends
  /// the web content process after a few seconds without sound. It keeps the
  /// process awake while an async script is pending. Each script outlasts the
  /// timer interval, so a remounted WebView or a lost completion leaves no gap.
  private func holdPlayback() {
    guard keepPlayingTimer == nil, containerTag != nil else {
      return
    }

    renewBackgroundTask()
    runKeepPlayingScript()
    keepPlayingTimer = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in
      self?.runKeepPlayingScript()
    }
  }

  private func runKeepPlayingScript() {
    guard let containerTag, let webView = findWebView(in: containerTag) else {
      return
    }

    webView.callAsyncJavaScript(
      keepPlayingScript,
      arguments: ["muted": isStreamMuted],
      in: nil,
      in: .page
    ) { [weak self] result in
      guard let self, keepPlayingTimer != nil,
            case let .success(isPlaying) = result, isPlaying as? Bool == true
      else {
        return
      }

      renewBackgroundTask()
    }
  }

  private func releasePlayback() {
    guard let keepPlayingTimer else {
      return
    }

    keepPlayingTimer.invalidate()
    self.keepPlayingTimer = nil
    endBackgroundTask()

    if let containerTag {
      findWebView(in: containerTag)?
        .evaluateJavaScript("window.__foamKeepPlaying = false", completionHandler: nil)
    }
  }

  /// An expired task does not come back, so a new one starts while the stream
  /// plays. A later silence then has a live task.
  private func renewBackgroundTask() {
    let previousTask = backgroundTask
    backgroundTask = UIApplication.shared.beginBackgroundTask(
      withName: "BackgroundAudio",
      expirationHandler: { [weak self] in self?.endBackgroundTask() }
    )
    UIApplication.shared.endBackgroundTask(previousTask)
  }

  private func endBackgroundTask() {
    UIApplication.shared.endBackgroundTask(backgroundTask)
    backgroundTask = .invalid
  }

  private func findWebView(in containerTag: Int) -> WKWebView? {
    appContext?.findView(withTag: containerTag, ofType: UIView.self)?.findWebView()
  }

  private func setPlaying(_ playing: Bool) {
    if playing {
      holdPlayback()
    } else {
      releasePlayback()
    }

    let center = MPNowPlayingInfoCenter.default()
    guard var info = center.nowPlayingInfo else {
      return
    }

    info[MPNowPlayingInfoPropertyPlaybackRate] = playing ? 1.0 : 0.0
    center.nowPlayingInfo = info
  }

  private func stop() {
    releasePlayback()
    containerTag = nil
    sessionObservers.forEach(NotificationCenter.default.removeObserver)
    sessionObservers.removeAll()
    isInterrupted = false

    artworkTask?.cancel()
    artworkTask = nil
    artworkUrl = nil

    for (command, target) in commandTargets {
      command.removeTarget(target)
    }
    commandTargets.removeAll()
    MPNowPlayingInfoCenter.default().nowPlayingInfo = nil

    let streamMayStillPlayInApp = UIApplication.shared.applicationState == .active
    if !streamMayStillPlayInApp {
      deactivateSession()
    }
  }

  private func deactivateSession() {
    guard hasActivatedSession else {
      return
    }

    hasActivatedSession = false
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }

  private func command(playing: Bool) {
    isInterrupted = false
    setPlaying(playing)
    sendEvent("onRemoteCommand", ["command": playing ? "play" : "pause"])
  }

  private func registerRemoteCommands() {
    guard commandTargets.isEmpty else {
      return
    }

    let center = MPRemoteCommandCenter.shared()
    add(center.playCommand, playing: true)
    add(center.pauseCommand, playing: false)

    let toggle = center.togglePlayPauseCommand.addTarget { [weak self] _ in
      let isPlaying =
        (MPNowPlayingInfoCenter.default().nowPlayingInfo?[MPNowPlayingInfoPropertyPlaybackRate]
          as? Double ?? 0) > 0

      self?.command(playing: !isPlaying)
      return .success
    }
    commandTargets.append((center.togglePlayPauseCommand, toggle))
  }

  private func add(_ command: MPRemoteCommand, playing: Bool) {
    command.isEnabled = true
    let target = command.addTarget { [weak self] _ in
      self?.command(playing: playing)
      return .success
    }
    commandTargets.append((command, target))
  }

  private func loadArtwork(_ urlString: String?) {
    artworkTask?.cancel()
    artworkUrl = urlString

    guard let urlString, let url = URL(string: urlString) else {
      return
    }

    let task = URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
      guard let data, let image = UIImage(data: data) else {
        return
      }

      let artwork = MPMediaItemArtwork(boundsSize: image.size) { _ in image }
      DispatchQueue.main.async {
        let center = MPNowPlayingInfoCenter.default()
        guard self?.artworkUrl == urlString, var info = center.nowPlayingInfo else {
          return
        }

        info[MPMediaItemPropertyArtwork] = artwork
        center.nowPlayingInfo = info
      }
    }
    artworkTask = task
    task.resume()
  }
}

private extension BackgroundAudioModule {
  /// `keepPlayingScript` restarts a paused video, so it must stop when a call,
  /// another app or unplugged headphones pause the stream.
  func observeSession() {
    guard sessionObservers.isEmpty else {
      return
    }

    let center = NotificationCenter.default
    sessionObservers = [
      center.addObserver(
        forName: AVAudioSession.interruptionNotification,
        object: nil,
        queue: .main
      ) { [weak self] in self?.handleInterruption($0) },
      center.addObserver(
        forName: AVAudioSession.routeChangeNotification,
        object: nil,
        queue: .main
      ) { [weak self] in self?.handleRouteChange($0) }
    ]
  }

  func handleInterruption(_ notification: Notification) {
    let type = (notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt)
      .flatMap(AVAudioSession.InterruptionType.init)

    if type == .began, keepPlayingTimer != nil {
      command(playing: false)
      isInterrupted = true
      return
    }

    let options = AVAudioSession.InterruptionOptions(
      rawValue: notification.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0
    )

    if type == .ended, isInterrupted, options.contains(.shouldResume) {
      try? AVAudioSession.sharedInstance().setActive(true)
      command(playing: true)
    }
  }

  func handleRouteChange(_ notification: Notification) {
    let reason = (notification.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt)
      .flatMap(AVAudioSession.RouteChangeReason.init)

    if reason == .oldDeviceUnavailable, keepPlayingTimer != nil || isInterrupted {
      command(playing: false)
    }
  }
}

private extension UIView {
  func findWebView() -> WKWebView? {
    if let webView = self as? WKWebView {
      return webView
    }

    for subview in subviews {
      if let webview = subview.findWebView() {
        return webview
      }
    }
    return nil
  }
}

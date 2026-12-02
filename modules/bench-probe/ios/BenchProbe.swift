import QuartzCore
import UIKit

/// Stamps, on the main thread, when the awaited row's native props were
/// applied and when the next display refresh after that happened. Also
/// samples display-link intervals while a frame probe runs.
public final class BenchProbeClock {
  public static let shared = BenchProbeClock()

  public typealias Completion = (_ mountMs: Double, _ presentMs: Double) -> Void

  private var expected: String?
  private var mountMs: Double?
  private var presentMs: Double?
  private var waiter: Completion?
  private var displayLink: CADisplayLink?
  private var probing = false
  private var intervals: [Double] = []
  private var lastTick: CFTimeInterval = 0

  private init() {
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(chatListMounted(_:)),
      name: Notification.Name("foam.bench.chat-list-mounted"),
      object: nil
    )
  }

  @objc private func chatListMounted(_ notification: Notification) {
    guard let marker = notification.object as? String else { return }
    recordMount(marker)
  }

  static func wallNowMs() -> Double {
    Date().timeIntervalSince1970 * 1000
  }

  public func expect(_ marker: String) {
    expected = marker
    mountMs = nil
    presentMs = nil
  }

  public func recordMount(_ marker: String) {
    guard marker == expected, mountMs == nil else { return }
    mountMs = Self.wallNowMs()
    ensureDisplayLink()
  }

  public func wait(_ marker: String, _ completion: @escaping Completion) {
    guard marker == expected else {
      completion(-1, -1)
      return
    }
    if let mountMs, let presentMs {
      completion(mountMs, presentMs)
      return
    }
    waiter = completion
  }

  public func startFrameProbe() {
    intervals = []
    lastTick = 0
    probing = true
    ensureDisplayLink()
  }

  public func stopFrameProbe() -> [Double] {
    probing = false
    let result = intervals
    intervals = []
    stopDisplayLinkIfIdle()
    return result
  }

  private func ensureDisplayLink() {
    guard displayLink == nil else { return }
    let link = CADisplayLink(target: self, selector: #selector(tick(_:)))
    link.preferredFrameRateRange = CAFrameRateRange(minimum: 60, maximum: 60, preferred: 60)
    link.add(to: .main, forMode: .common)
    displayLink = link
  }

  @objc private func tick(_ link: CADisplayLink) {
    if probing {
      if lastTick > 0 {
        intervals.append((link.timestamp - lastTick) * 1000)
      }
      lastTick = link.timestamp
    }
    if mountMs != nil, presentMs == nil {
      // targetTimestamp is when the frame prepared in this tick reaches the display.
      let aheadMs = (link.targetTimestamp - CACurrentMediaTime()) * 1000
      presentMs = Self.wallNowMs() + aheadMs
      if let waiter, let mountMs, let presentMs {
        self.waiter = nil
        waiter(mountMs, presentMs)
      }
    }
    stopDisplayLinkIfIdle()
  }

  private func stopDisplayLinkIfIdle() {
    guard !probing, presentMs != nil || mountMs == nil else { return }
    displayLink?.invalidate()
    displayLink = nil
  }
}

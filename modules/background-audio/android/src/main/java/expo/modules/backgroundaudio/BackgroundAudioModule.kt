package expo.modules.backgroundaudio

import android.content.Intent
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.core.content.ContextCompat
import com.reactnativecommunity.webview.RNCWebView
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class BackgroundAudioOptions : Record {
  @Field
  val title: String = "Stream"

  @Field
  val subtitle: String? = null

  @Field
  val artworkUrl: String? = null
}

class BackgroundAudioModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("BackgroundAudio")

    Events("onRemoteCommand")

    OnCreate {
      BackgroundAudioService.onRemoteCommand = { command ->
        sendEvent("onRemoteCommand", mapOf("command" to command))
      }
    }

    Function("start") { options: BackgroundAudioOptions ->
      val context = appContext.reactContext ?: return@Function null
      val intent = Intent(context, BackgroundAudioService::class.java)
        .putExtra(BackgroundAudioService.EXTRA_TITLE, options.title)
        .putExtra(BackgroundAudioService.EXTRA_SUBTITLE, options.subtitle)
        .putExtra(BackgroundAudioService.EXTRA_ARTWORK_URL, options.artworkUrl)
      ContextCompat.startForegroundService(context, intent)
    }

    AsyncFunction("setPlaying") { playing: Boolean ->
      BackgroundAudioService.activeService?.setPlaying(playing)
    }.runOnQueue(Queues.MAIN)

    Function("stop") {
      val context = appContext.reactContext ?: return@Function null
      context.stopService(Intent(context, BackgroundAudioService::class.java))
    }

    // `injectJavaScript` goes through the Fabric command queue, which only drains on a frame.
    // A backgrounded app draws no frames, so this runs the script on the WebView itself.
    AsyncFunction("evaluateJavascript") { containerTag: Int, script: String ->
      val webView = appContext.findView<View>(containerTag)?.findWebView() ?: return@AsyncFunction false
      webView.evaluateJavascript(script, null)
      true
    }.runOnQueue(Queues.MAIN)

    Function("setKeepMediaPlayingWhenHidden") { enabled: Boolean ->
      RNCWebView.setKeepMediaPlayingWhenHidden(enabled)
    }

    OnDestroy {
      BackgroundAudioService.onRemoteCommand = null
      RNCWebView.setKeepMediaPlayingWhenHidden(false)
    }
  }
}

private fun View.findWebView(): WebView? {
  if (this is WebView) {
    return this
  }

  if (this !is ViewGroup) {
    return null
  }

  return (0 until childCount).firstNotNullOfOrNull { getChildAt(it).findWebView() }
}

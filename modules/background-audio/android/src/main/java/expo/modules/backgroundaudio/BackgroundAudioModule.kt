package expo.modules.backgroundaudio

import android.content.Intent
import androidx.core.content.ContextCompat
import com.reactnativecommunity.webview.RNCWebView
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class BackgroundAudioModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("BackgroundAudio")

    Function("start") { title: String ->
      val context = appContext.reactContext ?: return@Function null
      val intent = Intent(context, BackgroundAudioService::class.java)
        .putExtra(BackgroundAudioService.EXTRA_TITLE, title)
      ContextCompat.startForegroundService(context, intent)
    }

    Function("stop") {
      val context = appContext.reactContext ?: return@Function null
      context.stopService(Intent(context, BackgroundAudioService::class.java))
    }

    Function("setKeepMediaPlayingWhenHidden") { enabled: Boolean ->
      RNCWebView.setKeepMediaPlayingWhenHidden(enabled)
    }

    OnDestroy {
      RNCWebView.setKeepMediaPlayingWhenHidden(false)
    }
  }
}

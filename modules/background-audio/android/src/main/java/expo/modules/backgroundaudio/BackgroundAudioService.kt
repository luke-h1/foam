package expo.modules.backgroundaudio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

/**
 * The stream plays in a WebView, which has no media session of its own.
 * Android stops a backgrounded app's process unless a foreground service with
 * a visible notification holds it, and the CPU sleeps with the screen off
 * unless a wake lock is held.
 */
class BackgroundAudioService : Service() {
  private var wakeLock: PowerManager.WakeLock? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val title = intent?.getStringExtra(EXTRA_TITLE) ?: "Stream"

    ServiceCompat.startForeground(
      this,
      NOTIFICATION_ID,
      buildNotification(title),
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
      } else {
        0
      },
    )

    if (wakeLock == null) {
      val powerManager = getSystemService(POWER_SERVICE) as PowerManager
      wakeLock = powerManager
        .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "foam:background-audio")
        .apply {
          setReferenceCounted(false)
          acquire()
        }
    }

    return START_NOT_STICKY
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    stopSelf()
  }

  override fun onDestroy() {
    wakeLock?.release()
    wakeLock = null
    super.onDestroy()
  }

  private fun buildNotification(title: String): Notification {
    val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL_ID, "Background audio", NotificationManager.IMPORTANCE_LOW),
      )
    }

    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
    val contentIntent = launchIntent?.let {
      PendingIntent.getActivity(
        this,
        0,
        it,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }

    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_media_play)
      .setContentTitle(title)
      .setContentText("Playing audio in the background")
      .setContentIntent(contentIntent)
      .setOngoing(true)
      .setSilent(true)
      .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .build()
  }

  companion object {
    const val EXTRA_TITLE = "title"
    private const val CHANNEL_ID = "background-audio"
    private const val NOTIFICATION_ID = 4210
  }
}

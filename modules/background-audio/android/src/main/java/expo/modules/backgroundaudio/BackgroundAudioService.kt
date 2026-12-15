package expo.modules.backgroundaudio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.media.app.NotificationCompat.MediaStyle
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * The stream plays in a WebView, which has no media session of its own.
 * Android stops a backgrounded app's process unless a foreground service with
 * a visible notification holds it, and the CPU sleeps with the screen off
 * unless a wake lock is held.
 */
class BackgroundAudioService : Service() {
  private var wakeLock: PowerManager.WakeLock? = null
  private var mediaSession: MediaSessionCompat? = null
  private var metadata = BackgroundAudioMetadata("Stream", null, null)
  private var artwork: Bitmap? = null
  private var isPlaying = true
  private var isInForeground = false
  private val mainHandler = Handler(Looper.getMainLooper())

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    activeService = this
    mediaSession = MediaSessionCompat(this, "foam-background-audio").apply {
      setCallback(
        object : MediaSessionCompat.Callback() {
          override fun onPlay() {
            onRemoteCommand?.invoke(COMMAND_PLAY)
          }

          override fun onPause() {
            onRemoteCommand?.invoke(COMMAND_PAUSE)
          }

          override fun onStop() {
            onRemoteCommand?.invoke(COMMAND_PAUSE)
          }
        },
      )
      isActive = true
    }
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val command = when (intent?.action) {
      ACTION_PLAY -> COMMAND_PLAY
      ACTION_PAUSE -> COMMAND_PAUSE
      else -> null
    }

    if (command != null) {
      // A notification action can arrive after the service stopped. A service started without
      // startForegroundService needs no notification, so it only has to stop again.
      if (isInForeground) {
        onRemoteCommand?.invoke(command)
      } else {
        stopSelf()
      }
      return START_NOT_STICKY
    }

    metadata = BackgroundAudioMetadata(
      title = intent?.getStringExtra(EXTRA_TITLE) ?: "Stream",
      subtitle = intent?.getStringExtra(EXTRA_SUBTITLE),
      artworkUrl = intent?.getStringExtra(EXTRA_ARTWORK_URL),
    )
    artwork = cachedArtwork?.takeIf { it.first == metadata.artworkUrl }?.second
    isPlaying = true

    ServiceCompat.startForeground(
      this,
      NOTIFICATION_ID,
      updateSessionAndBuildNotification(),
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
      } else {
        0
      },
    )
    isInForeground = true

    holdWakeLock()

    if (artwork == null) {
      loadArtwork(metadata)
    }

    return START_NOT_STICKY
  }

  fun setPlaying(playing: Boolean) {
    isPlaying = playing

    if (playing) {
      holdWakeLock()
    } else {
      releaseWakeLock()
    }

    notificationManager().notify(NOTIFICATION_ID, updateSessionAndBuildNotification())
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    stopSelf()
  }

  override fun onDestroy() {
    releaseWakeLock()
    mediaSession?.run {
      isActive = false
      release()
    }
    mediaSession = null
    isInForeground = false
    if (activeService === this) {
      activeService = null
    }
    super.onDestroy()
  }

  private fun holdWakeLock() {
    if (wakeLock != null) {
      return
    }

    val powerManager = getSystemService(POWER_SERVICE) as PowerManager
    wakeLock = powerManager
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "foam:background-audio")
      .apply {
        setReferenceCounted(false)
        acquire()
      }
  }

  private fun releaseWakeLock() {
    wakeLock?.release()
    wakeLock = null
  }

  private fun loadArtwork(requestedMetadata: BackgroundAudioMetadata) {
    val url = requestedMetadata.artworkUrl ?: return

    thread(name = "foam-background-audio-artwork") {
      val bitmap = runCatching { downloadBitmap(url) }.getOrNull() ?: return@thread

      mainHandler.post {
        if (metadata != requestedMetadata || mediaSession == null) {
          return@post
        }

        artwork = bitmap
        cachedArtwork = url to bitmap
        notificationManager().notify(NOTIFICATION_ID, updateSessionAndBuildNotification())
      }
    }
  }

  private fun downloadBitmap(url: String): Bitmap? {
    val connection = URL(url).openConnection() as HttpURLConnection
    connection.connectTimeout = ARTWORK_TIMEOUT_MS
    connection.readTimeout = ARTWORK_TIMEOUT_MS

    return try {
      connection.inputStream.use { BitmapFactory.decodeStream(it) }
    } finally {
      connection.disconnect()
    }
  }

  private fun updateSessionAndBuildNotification(): Notification {
    val session = checkNotNull(mediaSession)

    session.setMetadata(
      MediaMetadataCompat.Builder()
        .putString(MediaMetadataCompat.METADATA_KEY_TITLE, metadata.title)
        .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, metadata.subtitle ?: metadata.title)
        .putBitmap(MediaMetadataCompat.METADATA_KEY_ART, artwork)
        .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, -1L)
        .build(),
    )

    session.setPlaybackState(
      PlaybackStateCompat.Builder()
        .setActions(
          PlaybackStateCompat.ACTION_PLAY or
            PlaybackStateCompat.ACTION_PAUSE or
            PlaybackStateCompat.ACTION_PLAY_PAUSE or
            PlaybackStateCompat.ACTION_STOP,
        )
        .setState(
          if (isPlaying) PlaybackStateCompat.STATE_PLAYING else PlaybackStateCompat.STATE_PAUSED,
          PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN,
          if (isPlaying) 1f else 0f,
        )
        .build(),
    )

    return buildNotification(session)
  }

  private fun buildNotification(session: MediaSessionCompat): Notification {
    val manager = notificationManager()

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

    val toggleAction = NotificationCompat.Action(
      if (isPlaying) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play,
      if (isPlaying) "Pause" else "Play",
      PendingIntent.getService(
        this,
        0,
        Intent(this, BackgroundAudioService::class.java)
          .setAction(if (isPlaying) ACTION_PAUSE else ACTION_PLAY),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      ),
    )

    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_media_play)
      .setContentTitle(metadata.title)
      .setContentText(metadata.subtitle)
      .setLargeIcon(artwork)
      .setContentIntent(contentIntent)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .addAction(toggleAction)
      .setStyle(
        MediaStyle()
          .setMediaSession(session.sessionToken)
          .setShowActionsInCompactView(0),
      )
      .setOngoing(true)
      .setSilent(true)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .build()
  }

  private fun notificationManager() = getSystemService(NOTIFICATION_SERVICE) as NotificationManager

  companion object {
    const val EXTRA_TITLE = "title"
    const val EXTRA_SUBTITLE = "subtitle"
    const val EXTRA_ARTWORK_URL = "artworkUrl"
    const val COMMAND_PLAY = "play"
    const val COMMAND_PAUSE = "pause"
    private const val CHANNEL_ID = "background-audio"
    private const val NOTIFICATION_ID = 4210
    private const val ACTION_PLAY = "expo.modules.backgroundaudio.PLAY"
    private const val ACTION_PAUSE = "expo.modules.backgroundaudio.PAUSE"
    private const val ARTWORK_TIMEOUT_MS = 5_000

    private var cachedArtwork: Pair<String, Bitmap>? = null

    @Volatile
    var activeService: BackgroundAudioService? = null
      private set

    var onRemoteCommand: ((String) -> Unit)? = null
  }
}

private data class BackgroundAudioMetadata(val title: String, val subtitle: String?, val artworkUrl: String?)

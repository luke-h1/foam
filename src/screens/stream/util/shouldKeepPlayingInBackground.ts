import { getPreferences } from '@app/store/preference-store';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

export function shouldKeepPlayingInBackground(): boolean {
  return BackgroundAudio.isAvailable && getPreferences().backgroundAudio;
}

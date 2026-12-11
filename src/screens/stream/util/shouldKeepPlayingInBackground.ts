import { getPreferences } from '@app/store/preference-store';

export function shouldKeepPlayingInBackground(): boolean {
  return process.env.EXPO_OS === 'android' && getPreferences().backgroundAudio;
}

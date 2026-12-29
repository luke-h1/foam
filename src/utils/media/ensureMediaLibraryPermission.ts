import { Alert, Linking } from 'react-native';

import * as MediaLibrary from 'expo-media-library';

export async function ensureMediaLibraryPermission(): Promise<boolean> {
  const { granted } = await MediaLibrary.requestPermissionsAsync();

  if (granted) {
    return true;
  }

  return new Promise(resolve => {
    Alert.alert(
      "Couldn't save to your photos",
      'Allow photo access in Settings.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: 'Open Settings',
          onPress: () => {
            void Linking.openSettings();
            resolve(false);
          },
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

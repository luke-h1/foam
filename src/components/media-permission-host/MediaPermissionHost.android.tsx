import { useSyncExternalStore } from 'react';
import { Linking, StyleSheet } from 'react-native';

import { AlertDialog, Text, TextButton } from '@expo/ui/jetpack-compose';

import { FoamComposeHost } from '@app/components/compose-host/FoamComposeHost';
import {
  getMediaPermissionState,
  resolveMediaPermissionPrompt,
  subscribeMediaPermission,
} from '@app/store/overlays/media-permission-store';
import { theme } from '@app/styles/themes';

export function MediaPermissionHost() {
  const prompt = useSyncExternalStore(
    subscribeMediaPermission,
    getMediaPermissionState,
    getMediaPermissionState,
  );

  if (!prompt) {
    return null;
  }

  return (
    <FoamComposeHost pointerEvents='box-none' style={StyleSheet.absoluteFill}>
      <AlertDialog
        colors={{
          containerColor: theme.color.surface,
          titleContentColor: theme.color.text,
          textContentColor: theme.color.textSecondary,
        }}
        onDismissRequest={() => resolveMediaPermissionPrompt()}
      >
        <AlertDialog.Title>
          <Text
            color={theme.color.text}
            style={{ typography: 'headlineSmall', fontWeight: '700' }}
          >
            {prompt.title}
          </Text>
        </AlertDialog.Title>
        <AlertDialog.Text>
          <Text
            color={theme.color.textSecondary}
            style={{ typography: 'bodyMedium' }}
          >
            {prompt.message}
          </Text>
        </AlertDialog.Text>
        <AlertDialog.DismissButton>
          <TextButton
            colors={{ contentColor: theme.color.textSecondary }}
            onClick={() => resolveMediaPermissionPrompt()}
          >
            <Text color={theme.color.textSecondary}>{prompt.cancelLabel}</Text>
          </TextButton>
        </AlertDialog.DismissButton>
        <AlertDialog.ConfirmButton>
          <TextButton
            colors={{ contentColor: theme.color.accent }}
            onClick={() => {
              void Linking.openSettings();
              resolveMediaPermissionPrompt();
            }}
          >
            <Text color={theme.color.accent}>{prompt.settingsLabel}</Text>
          </TextButton>
        </AlertDialog.ConfirmButton>
      </AlertDialog>
    </FoamComposeHost>
  );
}

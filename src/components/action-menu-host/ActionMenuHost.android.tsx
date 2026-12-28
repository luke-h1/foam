import { Fragment, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Column,
  HorizontalDivider,
  ListItem,
  ModalBottomSheet,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  fillMaxWidth,
  padding,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';

import { FoamComposeHost } from '@app/components/compose-host/FoamComposeHost';
import {
  dismissActionMenu,
  getActionMenuState,
  subscribeActionMenu,
} from '@app/store/overlays/action-menu-store';
import { theme } from '@app/styles/themes';

export function ActionMenuHost() {
  const options = useSyncExternalStore(
    subscribeActionMenu,
    getActionMenuState,
    getActionMenuState,
  );

  if (!options) {
    return null;
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents='box-none'>
      <View
        style={[StyleSheet.absoluteFill, styles.scrim]}
        pointerEvents='none'
      />
      <FoamComposeHost pointerEvents='box-none' style={StyleSheet.absoluteFill}>
        <ModalBottomSheet
          containerColor={theme.color.surface}
          contentColor={theme.color.text}
          onDismissRequest={dismissActionMenu}
          showDragHandle
          skipPartiallyExpanded
        >
          <Column
            horizontalAlignment='center'
            modifiers={[fillMaxWidth(), padding(16, 8, 16, 24)]}
            verticalArrangement={{ spacedBy: 8 }}
          >
            <Text
              color={theme.color.textSecondary}
              style={{ typography: 'titleSmall', textAlign: 'center' }}
            >
              {options.title}
            </Text>
            <Column modifiers={[fillMaxWidth()]}>
              {options.actions.map((action, index) => (
                <Fragment key={action.label}>
                  {index > 0 ? (
                    <HorizontalDivider color={theme.color.border} />
                  ) : null}
                  <ListItem
                    colors={{
                      containerColor: theme.color.surfaceElevated,
                      contentColor: theme.color.text,
                    }}
                    modifiers={[
                      clickable(() => {
                        dismissActionMenu();
                        requestAnimationFrame(() => action.onPress());
                      }),
                    ]}
                  >
                    <ListItem.HeadlineContent>
                      <Text
                        color={theme.color.text}
                        style={{ typography: 'titleMedium', fontWeight: '600' }}
                      >
                        {action.label}
                      </Text>
                    </ListItem.HeadlineContent>
                  </ListItem>
                </Fragment>
              ))}
            </Column>
            <TextButton
              colors={{ contentColor: theme.color.textSecondary }}
              modifiers={[fillMaxWidth(), paddingAll(4)]}
              onClick={dismissActionMenu}
            >
              <Text
                color={theme.color.textSecondary}
                style={{ typography: 'titleMedium', fontWeight: '600' }}
              >
                Cancel
              </Text>
            </TextButton>
          </Column>
        </ModalBottomSheet>
      </FoamComposeHost>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
});

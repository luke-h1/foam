import {
  Platform,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import { ContentUnavailableView, Host } from '@expo/ui/swift-ui';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { type SFSymbol, SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

/**
 * ContentUnavailableView is iOS 17+; its native body is empty on iOS 16, so
 * earlier versions keep the JS layout.
 */
const supportsContentUnavailableView =
  Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 17;

export interface EmptyStateProps {
  heading: string;
  iconName: SFSymbol;
  button?: string;
  buttonOnPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({
  heading,
  iconName,
  button,
  buttonOnPress,
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      {supportsContentUnavailableView ? (
        <Host style={styles.iosHost}>
          <ContentUnavailableView title={heading} systemImage={iconName} />
        </Host>
      ) : (
        <>
          <SymbolView
            name={iconName}
            size={44}
            tintColor={theme.color.textSecondary}
          />
          <Text type='title' align='center'>
            {heading}
          </Text>
        </>
      )}
      {button && buttonOnPress ? (
        <ActionButton title={button} size='small' onPress={buttonOnPress} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
    gap: theme.space16,
    justifyContent: 'center',
    paddingBottom: theme.space48,
    paddingHorizontal: theme.space24,
  },
  iosHost: {
    alignSelf: 'stretch',
    flex: 1,
  },
});

import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { type SFSymbol, SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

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
      <SymbolView
        name={iconName}
        size={44}
        tintColor={theme.color.textSecondary}
      />
      <Text type='title' align='center'>
        {heading}
      </Text>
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
});

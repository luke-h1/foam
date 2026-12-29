import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { PressableArea } from '@app/components/pressable-area/PressableArea';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

interface SectionHeaderProps {
  title: string;
  detail?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({
  title,
  detail,
  actionLabel,
  onActionPress,
  style,
}: SectionHeaderProps) {
  return (
    <View style={[styles.header, style]} accessibilityRole='header'>
      <Text type='title' numberOfLines={1} style={styles.title}>
        {title}
        {detail ? (
          <Text type='title' weight='normal' color='textSecondary' tabular>
            {`  ${detail}`}
          </Text>
        ) : null}
      </Text>

      {actionLabel && onActionPress ? (
        <PressableArea onPress={onActionPress} hitSlop={theme.space12}>
          <Text type='subhead' color='accent'>
            {actionLabel}
          </Text>
        </PressableArea>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: theme.space12,
    paddingBottom: theme.space8,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space24,
  },
  title: {
    flex: 1,
  },
});

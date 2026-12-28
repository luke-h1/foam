import { StyleSheet, View } from 'react-native';
import type { PropsWithChildren } from 'react';

import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

/**
 * A row for a value that is too long to sit beside its label.
 */
export function ValueRow({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.row}>
      <Text type='subhead' weight='semibold'>
        {title}
      </Text>
      <Text type='footnote' variant='mono' color='textSecondary'>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: theme.space4,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
});

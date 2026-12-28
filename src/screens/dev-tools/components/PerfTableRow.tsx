import { StyleSheet, View } from 'react-native';

import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

interface PerfTableRowProps {
  /**
   * The header labels. They also key the cells.
   */
  columns: readonly string[];
  cells?: readonly string[];
}

/**
 * One line of a benchmark table. Leave out `cells` to draw the header line.
 */
export function PerfTableRow({ columns, cells }: PerfTableRowProps) {
  return (
    <View style={styles.row}>
      {columns.map((column, index) => (
        <Text
          key={column}
          type='caption'
          variant='mono'
          color={cells ? 'textSecondary' : 'text'}
          align={index === 0 ? 'left' : 'right'}
          style={index === 0 ? styles.firstCell : styles.cell}
        >
          {cells ? cells[index] : column}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
  },
  firstCell: {
    flex: 2,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: theme.space4,
  },
});

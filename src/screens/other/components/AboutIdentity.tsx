import { StyleSheet, View } from 'react-native';

import { Image } from '@app/components/image/Image';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

const appIconProduction = require('../../../../assets/app-icon/app-icon-production.png');

export function AboutIdentity() {
  return (
    <View style={styles.row}>
      <Image source={appIconProduction} style={styles.appIcon} />
      <Text type='headline'>Foam</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  appIcon: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    height: 52,
    width: 52,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
  },
});

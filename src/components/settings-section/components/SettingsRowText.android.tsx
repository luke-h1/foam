import { ListItem, Text } from '@expo/ui/jetpack-compose';

import { theme } from '@app/styles/themes';

export function SettingsRowText({
  title,
  danger,
}: {
  title: string;
  danger?: boolean;
}) {
  return (
    <ListItem.HeadlineContent>
      <Text
        color={danger ? theme.color.red : theme.color.text}
        style={{ typography: 'titleMedium' }}
      >
        {title}
      </Text>
    </ListItem.HeadlineContent>
  );
}

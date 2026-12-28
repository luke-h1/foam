import { ListItem, Text } from '@expo/ui/jetpack-compose';

import { theme } from '@app/styles/themes';

interface SettingsRowTextProps {
  title: string;
  subtitle?: string;
  danger?: boolean;
}

export function SettingsRowText({
  title,
  subtitle,
  danger,
}: SettingsRowTextProps) {
  return (
    <>
      <ListItem.HeadlineContent>
        <Text
          color={danger ? theme.color.red : theme.color.text}
          style={{ typography: 'titleMedium' }}
        >
          {title}
        </Text>
      </ListItem.HeadlineContent>
      {subtitle ? (
        <ListItem.SupportingContent>
          <Text
            color={theme.color.textSecondary}
            style={{ typography: 'bodyMedium' }}
          >
            {subtitle}
          </Text>
        </ListItem.SupportingContent>
      ) : null}
    </>
  );
}

import { useRef } from 'react';
import { StyleSheet, type TextInputInstance, View } from 'react-native';

import { SearchField } from '@app/components/ui/search-field/SearchField';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';
import { normaliseChatUsername } from '@app/utils/chat/chat-usernames/normaliseChatUsername';

interface ChannelFieldProps {
  channelLogin: string | null;
  channelName?: string;
  isLoading: boolean;
  isChannelMissing: boolean;
  isError: boolean;
  onChangeChannel: (login: string | null) => void;
}

export function ChannelField({
  channelLogin,
  channelName,
  isLoading,
  isChannelMissing,
  isError,
  onChangeChannel,
}: ChannelFieldProps) {
  const inputRef = useRef<TextInputInstance>(null);

  const handleClear = () => {
    inputRef.current?.clear();
    onChangeChannel(null);
  };

  return (
    <View style={styles.wrap}>
      <SearchField
        ref={inputRef}
        accessibilityLabel='Channel'
        clearLabel='Clear channel'
        placeholder='Add a channel'
        showClear={Boolean(channelLogin)}
        spellCheck={false}
        onClear={handleClear}
        onSubmitEditing={event => {
          const login = normaliseChatUsername(event.nativeEvent.text);
          onChangeChannel(login || null);
        }}
      />

      {channelLogin ? (
        <Text type='footnote' color='textSecondary' style={styles.status}>
          {getChannelStatus({
            channelLogin,
            channelName,
            isLoading,
            isChannelMissing,
            isError,
          })}
        </Text>
      ) : null}
    </View>
  );
}

interface GetChannelStatusOptions {
  channelLogin: string;
  channelName: string | undefined;
  isLoading: boolean;
  isChannelMissing: boolean;
  isError: boolean;
}

function getChannelStatus({
  channelLogin,
  channelName,
  isLoading,
  isChannelMissing,
  isError,
}: GetChannelStatusOptions) {
  if (isError) {
    return `Couldn't load ${channelLogin}. Check your connection.`;
  }

  if (isChannelMissing) {
    return `No channel called ${channelLogin}.`;
  }

  if (isLoading) {
    return `Loading ${channelLogin}…`;
  }

  return `Showing ${channelName ?? channelLogin}'s emotes and badges first.`;
}

const styles = StyleSheet.create({
  status: {
    paddingHorizontal: theme.space4,
  },
  wrap: {
    gap: theme.space8,
    paddingBottom: theme.space12,
    paddingHorizontal: theme.space16,
  },
});

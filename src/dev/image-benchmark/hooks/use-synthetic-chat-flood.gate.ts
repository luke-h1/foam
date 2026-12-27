import type { UseSyntheticChatFloodOptions } from './use-synthetic-chat-flood';

let useSyntheticChatFlood: (
  args: UseSyntheticChatFloodOptions,
) => void = () => {};

if (
  process.env.EXPO_PUBLIC_APP_VARIANT === 'development' ||
  process.env.EXPO_PUBLIC_APP_VARIANT === 'internal' ||
  process.env.EXPO_PUBLIC_APP_VARIANT === 'e2e'
) {
  useSyntheticChatFlood =
    require('./use-synthetic-chat-flood').useSyntheticChatFlood;
}

export { useSyntheticChatFlood };

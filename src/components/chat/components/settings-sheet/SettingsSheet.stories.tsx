import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Meta, StoryObj } from '@storybook/react';

import { SettingsSheet, type SettingsSheetProps } from './SettingsSheet';

const meta = {
  title: 'components/Chat/SettingsSheet',
  component: SettingsSheet,
  decorators: [
    Story => (
      <SafeAreaProvider>
        <View
          style={{
            flex: 1,
            backgroundColor: '#0E0E10',
            justifyContent: 'flex-end',
          }}
        >
          <Story />
        </View>
      </SafeAreaProvider>
    ),
  ],
  args: {
    onClearCache: () => {},
    onDismiss: () => {},
    onOpenChatters: () => {},
    onOpenMessageSearch: () => {},
    onOpenSavedPhrases: () => {},
    onReconnect: () => {},
    onRefetchEmotes: () => {},
  },
} satisfies Meta<typeof SettingsSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

type SheetWrapperProps = Omit<SettingsSheetProps, 'onDismiss'>;

function SheetWrapper(props: SheetWrapperProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      {isMounted ? (
        <SettingsSheet {...props} onDismiss={() => setIsMounted(false)} />
      ) : null}
    </View>
  );
}

function renderSheetStory({
  onDismiss: _onDismiss,
  ...sheetArgs
}: SettingsSheetProps) {
  return <SheetWrapper {...sheetArgs} />;
}

export const Default: Story = {
  render: renderSheetStory,
};

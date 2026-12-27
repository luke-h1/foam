import { Stack } from 'expo-router';

import { selection } from '@app/lib/haptics';
import {
  type StreamListLayout,
  updatePreferences,
  usePreference,
} from '@app/store/preference-store';

import type { StreamListLayoutMenuProps } from './StreamListLayoutMenu.types';

export function StreamListLayoutMenu({
  preference,
  hidden = false,
}: StreamListLayoutMenuProps) {
  const layout = usePreference(preference);

  const chooseLayout = (next: StreamListLayout) => {
    selection();
    updatePreferences({ [preference]: next });
  };

  return (
    <Stack.Toolbar placement='right'>
      <Stack.Toolbar.Menu
        accessibilityLabel='Layout'
        hidden={hidden}
        icon='ellipsis'
        title='Layout'
      >
        <Stack.Toolbar.MenuAction
          icon='list.bullet'
          isOn={layout === 'compact'}
          onPress={() => chooseLayout('compact')}
        >
          {/* oxlint-disable-next-line react-doctor/rn-no-raw-text -- MenuAction reads its title from string children and renders a native UIAction, not a View. */}
          Compact
        </Stack.Toolbar.MenuAction>
        <Stack.Toolbar.MenuAction
          icon='rectangle.grid.1x2'
          isOn={layout === 'media'}
          onPress={() => chooseLayout('media')}
        >
          {/* oxlint-disable-next-line react-doctor/rn-no-raw-text -- MenuAction reads its title from string children and renders a native UIAction, not a View. */}
          Media
        </Stack.Toolbar.MenuAction>
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  );
}

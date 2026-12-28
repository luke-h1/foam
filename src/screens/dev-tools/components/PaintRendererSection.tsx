import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsSegmentedRow } from '@app/components/settings-section/SettingsSegmentedRow';
import { updatePreferences, usePreference } from '@app/store/preference-store';
import { isDevToolsEnabled } from '@app/utils/dev-tools/isDevToolsEnabled';

import { PAINT_RENDERER_HELP, PAINT_RENDERER_OPTIONS } from '../constants';

export function PaintRendererSection() {
  const sevenTvPaintRenderer = usePreference('sevenTvPaintRenderer');

  if (!isDevToolsEnabled) {
    return null;
  }

  return (
    <SettingsSection footer={PAINT_RENDERER_HELP}>
      <SettingsSegmentedRow
        title='7TV paint renderer'
        options={PAINT_RENDERER_OPTIONS}
        value={sevenTvPaintRenderer}
        onValueChange={value =>
          updatePreferences({ sevenTvPaintRenderer: value })
        }
      />
    </SettingsSection>
  );
}

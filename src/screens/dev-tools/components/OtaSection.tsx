import * as Updates from 'expo-updates';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';

export function OTASection() {
  return (
    <SettingsSection title='Current update'>
      <SettingsLinkRow
        title='Runtime version'
        value={Updates.runtimeVersion ?? 'Unknown'}
      />
      <SettingsLinkRow title='Channel' value={Updates.channel || 'Unknown'} />
      <SettingsLinkRow
        title='Created'
        value={
          Updates.createdAt?.toLocaleString('en-US', {
            timeZoneName: 'short',
          }) ?? 'Unknown'
        }
      />
      <SettingsLinkRow
        title='Embedded'
        value={Updates.isEmbeddedLaunch ? 'Yes' : 'No'}
      />
      <SettingsLinkRow
        title='Emergency launch'
        value={Updates.isEmergencyLaunch ? 'Yes' : 'No'}
      />
      <SettingsLinkRow
        title='Launch duration'
        value={
          Updates.launchDuration
            ? `${Updates.launchDuration.toFixed(0)} ms`
            : 'Unknown'
        }
      />
      <SettingsLinkRow title='ID' value={Updates.updateId ?? 'None'} />
    </SettingsSection>
  );
}

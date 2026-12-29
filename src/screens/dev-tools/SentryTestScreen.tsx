import { useState } from 'react';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { getSentryStatus, verifySentryDelivery } from '@app/lib/sentry';

function SentryTestError(): never {
  throw new Error('Sentry test error from Foam dev tools');
}

type DeliveryState =
  | { status: 'idle' }
  | { status: 'sending' }
  | { status: 'done'; eventId: string | undefined; flushed: boolean };

function getDeliveryResult(delivery: DeliveryState): string | undefined {
  if (delivery.status !== 'done') {
    return undefined;
  }

  return delivery.flushed
    ? `Delivered (event ${delivery.eventId ?? 'unknown'})`
    : "Couldn't confirm that the event was sent.";
}

export function SentryTestScreen() {
  const [shouldThrow, setShouldThrow] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryState>({ status: 'idle' });

  const status = getSentryStatus();

  async function handleVerifyDelivery() {
    setDelivery({ status: 'sending' });

    try {
      const result = await verifySentryDelivery();
      setDelivery({
        status: 'done',
        eventId: result.eventId,
        flushed: result.flushed,
      });
    } catch {
      setDelivery({ status: 'done', eventId: undefined, flushed: false });
    }
  }

  return (
    <SettingsScreen>
      {shouldThrow ? <SentryTestError /> : null}

      <SettingsSection title='Status'>
        <SettingsLinkRow
          title='Enabled'
          value={status.enabled ? 'Yes' : 'No'}
        />
        <SettingsLinkRow
          title='DSN'
          value={status.hasDsn ? 'Present' : 'Missing'}
        />
        <SettingsLinkRow title='Environment' value={status.environment} />
        <SettingsLinkRow title='Release' value={status.release || 'Unknown'} />
        <SettingsLinkRow title='Dist' value={status.dist || 'Unknown'} />
        <SettingsLinkRow title='Debug' value={status.debug ? 'Yes' : 'No'} />
      </SettingsSection>

      <SettingsSection footer={getDeliveryResult(delivery)}>
        <SettingsRow
          title={delivery.status === 'sending' ? 'Sending' : 'Verify delivery'}
          disabled={delivery.status === 'sending'}
          onPress={() => void handleVerifyDelivery()}
        />
        <SettingsRow
          title='Throw test error'
          danger
          onPress={() => setShouldThrow(true)}
        />
      </SettingsSection>
    </SettingsScreen>
  );
}

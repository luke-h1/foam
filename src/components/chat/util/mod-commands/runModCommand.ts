import { toast } from 'sonner-native';

import type { LogMetadataValue } from '@app/utils/log/sanitiseLogValue';
import { logger } from '@app/utils/logger';

import { executeModCommand } from './executeModCommand';
import type { ModCommand } from './parseModCommand';

export function runModCommand(
  command: ModCommand,
  channelId: string,
  currentUserId: string | undefined,
): void {
  const moderatorId = currentUserId?.trim();

  if (!moderatorId) {
    toast.error('Sign in to moderate this channel');
    return;
  }

  executeModCommand(command, { broadcasterId: channelId, moderatorId })
    .then(successMessage => toast.success(successMessage))
    .catch((error: LogMetadataValue) => {
      logger.chat.warn('Mod command failed', {
        error,
        command: command.type,
        channel_id: channelId,
      });
      toast.error("Couldn't apply that. Check that you moderate this channel.");
    });
}

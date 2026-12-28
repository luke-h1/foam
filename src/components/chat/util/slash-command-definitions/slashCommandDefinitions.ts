import type { SlashCommandDefinition } from '@app/components/chat/util/slash-command-definitions/types';

export const SLASH_COMMAND_DEFINITIONS: SlashCommandDefinition[] = [
  {
    name: 'timeout',
    description: 'Time out a user',
    argHint: 'username [seconds] [reason]',
  },
  { name: 'ban', description: 'Ban a user', argHint: 'username [reason]' },
  {
    name: 'unban',
    aliases: ['untimeout'],
    description: 'Remove a ban or timeout',
    argHint: 'username',
  },
  {
    name: 'warn',
    description: 'Warn a user',
    argHint: 'username reason',
  },
  {
    name: 'announce',
    description: 'Send an announcement',
    argHint: 'message',
  },
  {
    name: 'shoutout',
    aliases: ['so'],
    description: 'Give a user a shoutout',
    argHint: 'username',
  },
  {
    name: 'slow',
    description: 'Turn on slow mode',
    argHint: '[seconds]',
  },
  { name: 'slowoff', description: 'Turn off slow mode' },
  {
    name: 'followers',
    description: 'Turn on followers-only mode',
    argHint: '[minutes]',
  },
  { name: 'followersoff', description: 'Turn off followers-only mode' },
  { name: 'subscribers', description: 'Turn on subscribers-only mode' },
  { name: 'subscribersoff', description: 'Turn off subscribers-only mode' },
  { name: 'emoteonly', description: 'Turn on emote-only mode' },
  { name: 'emoteonlyoff', description: 'Turn off emote-only mode' },
  { name: 'uniquechat', description: 'Turn on unique-chat mode' },
  { name: 'uniquechatoff', description: 'Turn off unique-chat mode' },
  { name: 'shield', description: 'Turn on shield mode' },
  { name: 'shieldoff', description: 'Turn off shield mode' },
  { name: 'refresh', description: 'Reload emotes and badges' },
];

import type { ChatTransientChannelState } from '@app/store/chat/observables/chat-transient-state';
import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import type { MessageToken } from '@app/types/chat/messageToken';
import { normaliseChatUsername } from '@app/utils/chat/chat-usernames/normaliseChatUsername';
import { messageMentionsLogin } from '@app/utils/chat/derive-chat-body/scanChatBody';
import { normaliseChatText } from '@app/utils/chat/normaliseChatText';
import { replaceEmotesWithText } from '@app/utils/chat/replaceEmotesWithText';

const messageTextCache = new WeakMap<MessageToken[], string>();

const normalisedMessageFieldsCache = new WeakMap<
  FilterableMessage,
  {
    body: string;
    login: string;
    sender: string;
    username: string;
  }
>();

type FilterableMessage = Pick<
  AnyChatMessageType,
  'message' | 'message_id' | 'sender' | 'userstate'
>;

export interface VisibleMessagesOptions extends Partial<
  Pick<
    ChatTransientChannelState,
    'hiddenPhrases' | 'hiddenUsers' | 'searchQuery' | 'showOnlyMentions'
  >
> {
  currentUsername?: string;
}

function getMessageText(message: FilterableMessage): string {
  const cached = messageTextCache.get(message.message);

  if (cached) {
    return cached;
  }

  const text = replaceEmotesWithText(message.message);
  messageTextCache.set(message.message, text);
  return text;
}

function getNormalisedMessageFields(message: FilterableMessage) {
  const cached = normalisedMessageFieldsCache.get(message);

  if (cached) {
    return cached;
  }

  const fields = {
    body: normaliseChatText(getMessageText(message)),
    login: normaliseChatUsername(message.userstate.login),
    sender: normaliseChatUsername(message.sender),
    username: normaliseChatUsername(message.userstate.username),
  };

  normalisedMessageFieldsCache.set(message, fields);
  return fields;
}

function messageMatchesSearch(
  message: FilterableMessage,
  searchQuery: string,
): boolean {
  if (!searchQuery) {
    return true;
  }

  const { sender, username, login, body } = getNormalisedMessageFields(message);

  return (
    sender.includes(searchQuery) ||
    username.includes(searchQuery) ||
    login.includes(searchQuery) ||
    body.includes(searchQuery)
  );
}

function messageHiddenByPhrase(
  message: FilterableMessage,
  hiddenPhrases: readonly string[],
): boolean {
  if (hiddenPhrases.length === 0) {
    return false;
  }

  const { body } = getNormalisedMessageFields(message);

  return hiddenPhrases.some(phrase => body.includes(phrase));
}

function messageHiddenByUser(
  message: FilterableMessage,
  hiddenUsers: ReadonlySet<string>,
): boolean {
  if (hiddenUsers.size === 0) {
    return false;
  }

  const { sender, username, login } = getNormalisedMessageFields(message);

  return (
    hiddenUsers.has(sender) ||
    hiddenUsers.has(username) ||
    hiddenUsers.has(login)
  );
}

function normaliseList(
  values: string[] | undefined,
  normalise: (value: string) => string,
): string[] {
  if (!values || values.length === 0) {
    return [];
  }

  const normalisedValues: string[] = [];

  for (const value of values) {
    const normalisedValue = normalise(value);
    if (normalisedValue) {
      normalisedValues.push(normalisedValue);
    }
  }

  return normalisedValues;
}

export function getVisibleMessages<TMessage extends FilterableMessage>(
  messages: TMessage[],
  options: VisibleMessagesOptions = {},
): TMessage[] {
  const searchQuery = normaliseChatText(options.searchQuery);
  const showOnlyMentions = options.showOnlyMentions === true;
  const hasSearch = searchQuery.length > 0;

  if (
    !showOnlyMentions &&
    !hasSearch &&
    !options.hiddenUsers?.length &&
    !options.hiddenPhrases?.length
  ) {
    return messages;
  }

  const currentLogin = normaliseChatUsername(options.currentUsername);

  const hiddenUsers = new Set(
    normaliseList(options.hiddenUsers, normaliseChatUsername),
  );

  const hiddenPhrases = normaliseList(options.hiddenPhrases, normaliseChatText);

  return messages.filter(message => {
    if (
      showOnlyMentions &&
      !messageMentionsLogin(message.message, currentLogin)
    ) {
      return false;
    }

    if (!messageMatchesSearch(message, searchQuery)) {
      return false;
    }

    if (messageHiddenByUser(message, hiddenUsers)) {
      return false;
    }

    if (messageHiddenByPhrase(message, hiddenPhrases)) {
      return false;
    }

    return true;
  });
}

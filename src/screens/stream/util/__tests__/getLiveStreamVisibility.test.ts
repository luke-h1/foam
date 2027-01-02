import { getLiveStreamVisibility } from '../getLiveStreamVisibility';

const waitingForVideo = {
  isChatConnectionReady: false,
  isChatEnabled: true,
  isFocused: true,
  isStreamEnabled: true,
  isStreamRequestError: false,
  isStreamRequestSuccess: true,
  resolvedChannelId: '1',
  resolvedChannelLogin: 'cohhcarnage',
  shouldRenderChat: true,
  stream: {},
};

describe('getLiveStreamVisibility', () => {
  test('waits for the video before it connects chat', () => {
    const { shouldMountChat, shouldShowChatConnectionNotice } =
      getLiveStreamVisibility(waitingForVideo);

    expect({ shouldMountChat, shouldShowChatConnectionNotice }).toEqual({
      shouldMountChat: false,
      shouldShowChatConnectionNotice: true,
    });
  });

  test('connects chat at once when the channel is offline', () => {
    const { shouldMountChat, shouldShowChatConnectionNotice } =
      getLiveStreamVisibility({ ...waitingForVideo, stream: null });

    expect({ shouldMountChat, shouldShowChatConnectionNotice }).toEqual({
      shouldMountChat: true,
      shouldShowChatConnectionNotice: false,
    });
  });
});

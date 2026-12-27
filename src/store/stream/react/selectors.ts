import { useSelector } from '@legendapp/state/react';

import { videoLatencyDisplay$ } from '../video-latency';

export const useVideoLatencySeconds = () =>
  useSelector(() => {
    const seconds = videoLatencyDisplay$.get();

    return seconds === null ? null : Math.round(seconds);
  });

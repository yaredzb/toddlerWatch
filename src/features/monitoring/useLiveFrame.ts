import { useEffect, useState } from 'react';
import { services } from '../../services';

/**
 * Latest camera frame from the gateway, as an image URI, while `topic` is set.
 * Returns undefined for the demo backend, which uses still frames instead.
 */
export function useLiveFrame(topic: string | undefined): string | undefined {
  const [frame, setFrame] = useState<{ topic: string; uri: string }>();

  useEffect(() => {
    if (!topic) return;
    return services.video.subscribeFrames(topic, (uri) => setFrame({ topic, uri }));
  }, [topic]);

  // Ignore a frame left over from a previous topic.
  return topic && frame?.topic === topic ? frame.uri : undefined;
}

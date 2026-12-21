import { useLayoutEffect, type RefObject } from 'react';
import { handleTaskStorageMessage } from './taskStorage';

export function useTaskStorageBridge(frame: RefObject<HTMLIFrameElement | null>, projectId: string | null) {
  useLayoutEffect(() => {
    if (!projectId) return;
    const handleMessage = (event: MessageEvent) => {
      handleTaskStorageMessage(event, frame.current?.contentWindow, projectId);
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [frame, projectId]);
}

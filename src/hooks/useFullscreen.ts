import { useCallback, useEffect, useState } from 'react';
import {
  enterAppFullscreen,
  exitAppFullscreen,
  isDocumentFullscreen,
  isFullscreenSupported,
  subscribeFullscreenChange,
  toggleAppFullscreen,
} from '../utils/fullscreen';

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isDocumentFullscreen());
  const [isSupported] = useState<boolean>(() => isFullscreenSupported());

  useEffect(() => {
    setIsFullscreen(isDocumentFullscreen());
    return subscribeFullscreenChange((next) => {
      setIsFullscreen(next);
    });
  }, []);

  const enterFullscreen = useCallback(async () => {
    const ok = await enterAppFullscreen();
    setIsFullscreen(isDocumentFullscreen());
    return ok;
  }, []);

  const exitFullscreen = useCallback(async () => {
    const ok = await exitAppFullscreen();
    setIsFullscreen(isDocumentFullscreen());
    return ok;
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const nowFs = await toggleAppFullscreen();
    setIsFullscreen(isDocumentFullscreen());
    return nowFs;
  }, []);

  return {
    isFullscreen,
    isSupported,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}

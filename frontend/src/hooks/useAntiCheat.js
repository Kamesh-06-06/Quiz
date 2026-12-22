import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

export function useAntiCheat({ examId, attemptId, enabled }) {
  const [violationCount, setViolationCount] = useState(0);
  const [warningMessage, setWarningMessage] = useState('');
  const [flaggedForReview, setFlaggedForReview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const lastEventRef = useRef({ type: '', ts: 0 });
  const hadFullscreenRef = useRef(Boolean(document.fullscreenElement));

  const logEvent = useCallback(
    async (eventType, details = '') => {
      if (!enabled || !examId) return;

      // Deduplicate rapid back-to-back events of the same type within 1.5s
      const now = Date.now();
      if (lastEventRef.current.type === eventType && now - lastEventRef.current.ts < 1500) {
        return;
      }
      lastEventRef.current = { type: eventType, ts: now };

      try {
        const { data } = await api.post('/anti-cheat/events', {
          exam_id: Number(examId),
          attempt_id: attemptId || null,
          event_type: eventType,
          details,
        });
        setViolationCount(data.violationCount);
        setFlaggedForReview(Boolean(data.flaggedForReview));
        setWarningMessage(data.warningMessage || '');
      } catch {
        // Keep exam uninterrupted if logging fails transiently
      }
    },
    [enabled, examId, attemptId]
  );

  const enterFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen may require direct user gesture in some browsers
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    const onVisibilityChange = () => {
      if (document.hidden) {
        logEvent('tab_switch', 'Browser tab hidden or switched');
      }
    };

    const onBlur = () => {
      logEvent('focus_loss', 'Examination window lost focus');
    };

    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        hadFullscreenRef.current = true;
      } else if (hadFullscreenRef.current) {
        logEvent('fullscreen_exit', 'Exited fullscreen mode during examination');
      }
    };

    const onCopy = (e) => {
      e.preventDefault();
      logEvent('copy_attempt', 'Copy attempt blocked');
    };

    const onPaste = (e) => {
      e.preventDefault();
      logEvent('paste_attempt', 'Paste attempt blocked');
    };

    const onContextMenu = (e) => {
      e.preventDefault();
      logEvent('context_menu', 'Context menu attempt blocked');
    };

    const onBeforeUnload = (e) => {
      logEvent('navigation_attempt', 'Page reload or navigation attempted');
      e.preventDefault();
      e.returnValue = '';
    };

    const onOffline = () => {
      setIsOffline(true);
      logEvent('offline', 'Network connection lost');
    };

    const onOnline = () => {
      setIsOffline(false);
      logEvent('online', 'Network connection restored');
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    document.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [enabled, logEvent]);

  return {
    violationCount,
    warningMessage,
    flaggedForReview,
    isFullscreen,
    isOffline,
    enterFullscreen,
    dismissWarning: () => setWarningMessage(''),
  };
}

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { Icons } from './Icons';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const removeToast = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer?.timeoutId) clearTimeout(timer.timeoutId);
    timers.current.delete(id);
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 3500) => {
      const id = Date.now() + Math.random();
      const timer = {
        remaining: duration,
        expiresAt: Date.now() + duration,
        timeoutId: null,
        paused: false,
      };

      setToasts((prev) => [...prev, { id, message, type }]);
      timer.timeoutId = setTimeout(() => removeToast(id), duration);
      timers.current.set(id, timer);
    },
    [removeToast]
  );

  const pauseTimer = useCallback((id) => {
    const timer = timers.current.get(id);
    if (!timer || timer.paused) return;

    clearTimeout(timer.timeoutId);
    timer.remaining = Math.max(0, timer.expiresAt - Date.now());
    timer.paused = true;
  }, []);

  const resumeTimer = useCallback(
    (id) => {
      const timer = timers.current.get(id);
      if (!timer || !timer.paused) return;
      if (timer.remaining <= 0) {
        removeToast(id);
        return;
      }

      timer.paused = false;
      timer.expiresAt = Date.now() + timer.remaining;
      timer.timeoutId = setTimeout(() => removeToast(id), timer.remaining);
    },
    [removeToast]
  );

  useEffect(
    () => () => {
      timers.current.forEach(({ timeoutId }) => clearTimeout(timeoutId));
      timers.current.clear();
    },
    []
  );

  const toast = {
    success: (message, duration) => addToast(message, 'success', duration),
    error: (message, duration) => addToast(message, 'error', duration),
    info: (message, duration) => addToast(message, 'info', duration),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container" role="region" aria-label="Notifications">
        {toasts.map((toastItem) => (
          <div
            key={toastItem.id}
            className={`toast toast-${toastItem.type} show`}
            role={toastItem.type === 'error' ? 'alert' : 'status'}
            aria-live={toastItem.type === 'error' ? 'assertive' : 'polite'}
            aria-atomic="true"
            onMouseEnter={() => pauseTimer(toastItem.id)}
            onMouseLeave={() => resumeTimer(toastItem.id)}
            onFocusCapture={() => pauseTimer(toastItem.id)}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                resumeTimer(toastItem.id);
              }
            }}
          >
            <div className="toast-icon" aria-hidden="true">
              {toastItem.type === 'error' ? (
                <Icons.X size={15} />
              ) : toastItem.type === 'success' ? (
                <Icons.Check size={15} />
              ) : (
                <Icons.Dashboard size={15} />
              )}
            </div>
            <div className="toast-message">{toastItem.message}</div>
            <button
              type="button"
              className="toast-dismiss"
              onClick={() => removeToast(toastItem.id)}
              aria-label="Dismiss notification"
            >
              <Icons.X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

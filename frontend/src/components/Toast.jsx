import React, { createContext, useContext, useState, useCallback } from 'react';
import { Icons } from './Icons';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 3500) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  const toast = {
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur),
    info: (msg, dur) => addToast(msg, 'info', dur),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast toast-${t.type} show`}
            onClick={() => removeToast(t.id)}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
              {t.type === 'error' ? <Icons.X size={15} /> : t.type === 'success' ? <Icons.Check size={15} /> : <Icons.Dashboard size={15} />}
            </div>
            <div style={{ flex: 1, lineHeight: 1.4 }}>{t.message}</div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

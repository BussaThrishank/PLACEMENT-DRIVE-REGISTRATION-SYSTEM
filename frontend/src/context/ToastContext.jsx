import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const VARIANT_STYLES = {
  success: {
    container: 'border-emerald-200 bg-white text-slate-900',
    iconWrap: 'bg-emerald-50 text-emerald-700',
    Icon: CheckCircle2,
    label: 'Success',
  },
  error: {
    container: 'border-rose-200 bg-white text-slate-900',
    iconWrap: 'bg-rose-50 text-rose-700',
    Icon: AlertCircle,
    label: 'Error',
  },
  info: {
    container: 'border-brand-200 bg-white text-slate-900',
    iconWrap: 'bg-brand-50 text-brand-700',
    Icon: Info,
    label: 'Notice',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scheduleDismiss = useCallback(
    (id, duration = 5000) => {
      if (duration <= 0) return;
      const existing = timersRef.current.get(id);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        dismissToast(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const pauseDismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    ({ title, message, variant = 'info', duration = 5000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, variant, duration }]);
      scheduleDismiss(id, duration);
      return id;
    },
    [scheduleDismiss]
  );

  const toast = {
    success: (message, title = 'Success') => showToast({ title, message, variant: 'success' }),
    error: (message, title = 'Action Failed') => showToast({ title, message, variant: 'error', duration: 6500 }),
    info: (message, title = 'Notice') => showToast({ title, message, variant: 'info' }),
  };

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismissToast }}>
      {children}

      <div
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2.5 pointer-events-none"
      >
        {toasts.map((item) => {
          const style = VARIANT_STYLES[item.variant] || VARIANT_STYLES.info;
          const Icon = style.Icon;

          return (
            <div
              key={item.id}
              onMouseEnter={() => pauseDismiss(item.id)}
              onMouseLeave={() => scheduleDismiss(item.id, 3000)}
              onFocus={() => pauseDismiss(item.id)}
              onBlur={() => scheduleDismiss(item.id, 3000)}
              className={`toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-elevated ${style.container}`}
            >
              <span
                className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconWrap}`}
                aria-hidden="true"
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{item.title || style.label}</p>
                <p className="mt-0.5 text-sm leading-snug text-slate-600">{item.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Close notification"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
};

/** Avisos temporários de sucesso, alerta e erro. */
import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import '../components/ui/StateFeedback.css';

export type ToastTone = 'success' | 'error' | 'warning';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  notify: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        removeToast(id);
      }, 5000);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="kineo-toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((item) => {
          const Icon =
            item.tone === 'error'
              ? AlertCircle
              : item.tone === 'warning'
                ? AlertTriangle
                : CheckCircle2;

          return (
            <div
              key={item.id}
              className={`kineo-toast kineo-toast--${item.tone}`}
              role={item.tone === 'error' ? 'alert' : 'status'}
            >
              <Icon size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong style={{ display: 'block' }}>{item.title}</strong>
                {item.description && (
                  <span style={{ fontSize: 'var(--text-xs)', opacity: 0.92 }}>
                    {item.description}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="kineo-toast__close"
                onClick={() => removeToast(item.id)}
                aria-label="Dispensar notificação"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast deve ser utilizado dentro de ToastProvider');
  }
  return ctx;
}

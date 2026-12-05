/** Componente reutilizável do Design System: Alert. */
import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import './Alert.css';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error' | 'soft-pink';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onClose?: () => void;
  action?: ReactNode;
  className?: string;
}

export function Alert({
  variant = 'info',
  title,
  children,
  onClose,
  action,
  className = '',
}: AlertProps) {
  const IconComponent =
    variant === 'success'
      ? CheckCircle2
      : variant === 'warning'
        ? AlertTriangle
        : variant === 'error'
          ? AlertCircle
          : Info;

  return (
    <div
      className={`kineo-alert kineo-alert--${variant} ${className}`}
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <div className="kineo-alert__content">
        <IconComponent size={18} className="kineo-alert__icon" aria-hidden="true" />
        <div>
          {title && <strong className="kineo-alert__title">{title}</strong>}
          <div className="kineo-alert__message">{children}</div>
          {action && <div style={{ marginTop: 'var(--space-2)' }}>{action}</div>}
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          className="kineo-alert__close"
          onClick={onClose}
          aria-label="Fechar aviso"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

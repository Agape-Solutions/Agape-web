/** Componente reutilizável do Design System: StateFeedback. */
import type { ReactNode } from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import './StateFeedback.css';

export function Spinner({ label = 'Carregando dados...' }: { label?: string }) {
  return (
    <div className="kineo-spinner-wrap" role="status" aria-live="polite">
      <span className="kineo-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function SkeletonBlock({
  width = '100%',
  height = 20,
}: {
  width?: string | number;
  height?: number;
}) {
  return (
    <div
      className="kineo-skeleton"
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="kineo-state-box" role="status">
      <div className="kineo-state-box__icon" aria-hidden="true">
        {icon ?? <Inbox size={24} />}
      </div>
      <h3 className="kineo-state-box__title">{title}</h3>
      <p className="kineo-state-box__desc">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Não foi possível carregar as informações',
  description,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="kineo-state-box kineo-state-box--error" role="alert">
      <div className="kineo-state-box__icon" aria-hidden="true">
        <AlertCircle size={24} />
      </div>
      <h3 className="kineo-state-box__title">{title}</h3>
      <p className="kineo-state-box__desc">{description}</p>
      {onRetry && (
        <Button
          variant="outline"
          onClick={onRetry}
          leftIcon={<RefreshCw size={16} />}
        >
          Tentar novamente
        </Button>
      )}
    </div>
  );
}

/** Componente reutilizável do Design System: Card. */
import type { HTMLAttributes, ReactNode } from 'react';
import './Card.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  variant?: 'default' | 'elevated' | 'tinted';
  interactive?: boolean;
}

export function Card({
  title,
  subtitle,
  actions,
  variant = 'default',
  interactive = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  const classes = [
    'kineo-card',
    variant !== 'default' ? `kineo-card--${variant}` : '',
    interactive ? 'kineo-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...rest}>
      {(title || subtitle || actions) && (
        <div className="kineo-card__header">
          <div>
            {title && <h2 className="kineo-card__title">{title}</h2>}
            {subtitle && <p className="kineo-card__subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="kineo-card__actions">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

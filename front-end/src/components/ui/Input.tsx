/** Componente reutilizável do Design System: Input. */
import { useId, useState } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import './Field.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  success?: boolean;
  leftIcon?: ReactNode;
  hideLabel?: boolean;
}

export function Input({
  label,
  error,
  hint,
  success = false,
  leftIcon,
  hideLabel = false,
  type = 'text',
  id,
  required,
  className = '',
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const effectiveType = isPassword && showPassword ? 'text' : type;

  const describedBy = [
    error ? errorId : null,
    hint && !error ? hintId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  const controlClasses = [
    'kineo-field__control',
    leftIcon ? 'kineo-field__control--with-left-icon' : '',
    isPassword ? 'kineo-field__control--with-right-action' : '',
    error ? 'kineo-field__control--error' : '',
    success && !error ? 'kineo-field__control--success' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="kineo-field">
      <div className={hideLabel ? 'sr-only' : 'kineo-field__label-row'}>
        <label htmlFor={inputId} className="kineo-field__label">
          {label}
          {required && (
            <span className="kineo-field__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      </div>

      <div className="kineo-field__control-wrap">
        {leftIcon && (
          <span className="kineo-field__left-icon" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          type={effectiveType}
          className={controlClasses}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            className="kineo-field__right-action"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>

      {error && (
        <span id={errorId} className="kineo-field__error" role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          <span>{error}</span>
        </span>
      )}
      {!error && hint && (
        <span id={hintId} className="kineo-field__hint">
          {hint}
        </span>
      )}
    </div>
  );
}

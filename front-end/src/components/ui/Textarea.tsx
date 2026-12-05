/** Componente reutilizável do Design System: Textarea. */
import { useId } from 'react';
import type { TextareaHTMLAttributes } from 'react';
import { AlertCircle } from 'lucide-react';
import './Field.css';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Textarea({
  label,
  error,
  hint,
  id,
  required,
  className = '',
  ...rest
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  const describedBy = [
    error ? errorId : null,
    hint && !error ? hintId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="kineo-field">
      <div className="kineo-field__label-row">
        <label htmlFor={textareaId} className="kineo-field__label">
          {label}
          {required && (
            <span className="kineo-field__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      </div>

      <textarea
        id={textareaId}
        className={[
          'kineo-field__control',
          'kineo-field__textarea',
          error ? 'kineo-field__control--error' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...rest}
      />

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

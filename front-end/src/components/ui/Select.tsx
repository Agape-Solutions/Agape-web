/** Componente reutilizável do Design System: Select. */
import { useId } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { AlertCircle } from 'lucide-react';
import './Field.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  hint?: string;
  hideLabel?: boolean;
}

export function Select({
  label,
  options,
  placeholder,
  error,
  hint,
  hideLabel = false,
  id,
  required,
  className = '',
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;

  const describedBy = [
    error ? errorId : null,
    hint && !error ? hintId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="kineo-field">
      <div className={hideLabel ? 'sr-only' : 'kineo-field__label-row'}>
        <label htmlFor={selectId} className="kineo-field__label">
          {label}
          {required && (
            <span className="kineo-field__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      </div>

      <select
        id={selectId}
        className={[
          'kineo-field__control',
          error ? 'kineo-field__control--error' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled={required}>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>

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

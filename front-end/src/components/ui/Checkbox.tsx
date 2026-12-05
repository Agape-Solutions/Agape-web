/** Componente reutilizável do Design System: Checkbox. */
import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';
import './Field.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
}

export function Checkbox({ label, id, className = '', ...rest }: CheckboxProps) {
  const generatedId = useId();
  const checkboxId = id ?? generatedId;

  return (
    <label htmlFor={checkboxId} className={`kineo-check ${className}`}>
      <input id={checkboxId} type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  );
}

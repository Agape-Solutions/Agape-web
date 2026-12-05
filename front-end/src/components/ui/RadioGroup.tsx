/** Componente reutilizável do Design System: RadioGroup. */
import { useId } from 'react';
import './Field.css';

export interface RadioOption {
  value: string;
  label: string;
}

export interface RadioGroupProps {
  legend: string;
  name: string;
  value: string;
  options: RadioOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function RadioGroup({
  legend,
  name,
  value,
  options,
  onChange,
  disabled = false,
}: RadioGroupProps) {
  const groupId = useId();

  return (
    <fieldset className="kineo-radio-group" disabled={disabled}>
      <legend className="kineo-radio-group__legend">{legend}</legend>
      <div className="kineo-radio-group__options">
        {options.map((opt) => {
          const optId = `${groupId}-${opt.value}`;
          return (
            <label key={opt.value} htmlFor={optId} className="kineo-check">
              <input
                id={optId}
                type="radio"
                name={name}
                value={opt.value}
                checked={value === opt.value}
                onChange={() => onChange(opt.value)}
              />
              <span>{opt.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

import {useId} from 'react';
import {Plane, Truck, Ship, CheckCircle2, Circle} from 'lucide-react';
import FieldError, {errorProps} from './FieldError';

const modes = [
  {value: 'AIR', label: 'Air freight', Icon: Plane},
  {value: 'LAND', label: 'Land freight', Icon: Truck},
  {value: 'SEA', label: 'Sea freight', Icon: Ship},
];

// Native radios provide single selection, keyboard navigation and screen-reader semantics.
export default function FreightModeSelector({value, onChange, error, required = false}) {
  const id = useId();
  const errorId = `${id}-error`;
  return <fieldset className="freight-mode-selector">
    <legend className="text-sm font-medium">Freight mode{required ? ' *' : ''}</legend>
    <div className={`calculator-modes ${error ? 'has-error' : ''}`}>
      {modes.map(({value: mode, label, Icon}) => {
        const selected = value === mode;
        const Indicator = selected ? CheckCircle2 : Circle;
        return <label key={mode} className={`freight-mode-card ${selected ? 'is-selected' : ''}`}>
          <input className="freight-mode-radio" type="radio" name={`${id}-mode`} value={mode}
            checked={selected} onChange={() => onChange(mode)} aria-required={required}
            {...errorProps(errorId, error)}/>
          <span className="freight-mode-card-top" aria-hidden="true">
            <Icon size={28} strokeWidth={1.8}/><Indicator className="freight-mode-indicator" size={16}/>
          </span>
          <span>{label}</span>
        </label>;
      })}
    </div>
    <FieldError id={errorId} message={error}/>
  </fieldset>;
}

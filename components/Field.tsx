'use client';

import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { PASSWORD_RULES, passwordStrength } from '@/lib/account';
import { Icon } from './Icon';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
  error?: string;
  help?: ReactNode;
  /** Text before the value, such as a country code. */
  start?: string;
  end?: ReactNode;
}

export function Field({ label, error, help, start, end, className = '', ...input }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div className="relative">
        {start && <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-lg text-muted">{start}</span>}
        <input id={id} className={`field ${end ? 'pr-20' : ''} ${start ? 'pl-14' : ''} ${className}`} aria-invalid={error ? true : undefined} aria-describedby={`${id}-help`} {...input} />
        {end}
      </div>
      <div id={`${id}-help`} className="text-sm" aria-live="polite">
        {error ? <p className="mt-1.5 text-error">{error}</p> : help && <div className="mt-1.5 text-muted">{help}</div>}
      </div>
    </div>
  );
}

export function PasswordField({ guide, ...props }: Omit<Props, 'end' | 'type' | 'help'> & { /** Show the rules and how strong it is. */ guide?: boolean }) {
  const [shown, setShown] = useState(false);
  const value = String(props.value ?? '');
  const strength = passwordStrength(value);
  const level = { Weak: 1, Medium: 2, Strong: 3 }[strength];
  return (
    <div>
      <Field
        {...props}
        type={shown ? 'text' : 'password'}
        autoCapitalize="none"
        spellCheck={false}
        help={guide && 'Use 8+ characters with uppercase, lowercase, a number and a symbol.'}
        end={
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-2 my-auto h-11 rounded-lg px-3 font-semibold text-brand">
            {shown ? 'Hide' : 'Show'}
          </button>
        }
      />
      {guide && value && (
        <div className="mt-2 text-sm">
          <div className="flex items-center gap-3">
            <div className="grid flex-1 grid-cols-3 gap-1" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span key={n} className={`h-1.5 rounded-full ${n > level ? 'bg-line' : level === 1 ? 'bg-error' : level === 2 ? 'bg-bee' : 'bg-veg'}`} />
              ))}
            </div>
            <p role="status" className="font-semibold">
              <span className="sr-only">Password strength: </span>
              {strength}
            </p>
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {PASSWORD_RULES.map(([label, ok]) => (
              <li key={label} className={`flex items-center gap-1 ${ok(value) ? 'text-veg' : 'text-muted'}`}>
                <Icon name={ok(value) ? 'check' : 'minus'} className="size-3.5" />
                {label}
                <span className="sr-only">{ok(value) ? ' (done)' : ' (needed)'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

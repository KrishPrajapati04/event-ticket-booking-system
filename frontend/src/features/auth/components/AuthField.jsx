import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function AuthField({ name, label, type = 'text', hint, error, onChange, onInvalid, ...props }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const descriptionId = `${name}-description`;

  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium">{label}</label>
      <div className="relative">
        <input
          {...props}
          id={name}
          name={name}
          type={isPassword && visible ? 'text' : type}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? descriptionId : undefined}
          onChange={onChange}
          onInvalid={onInvalid}
          className={`min-h-12 w-full rounded-sm border bg-surface px-3.5 text-base text-ink transition-colors outline-offset-2 disabled:bg-canvas disabled:text-muted ${error ? 'border-accent-strong' : 'border-border hover:border-muted focus:border-accent-strong'} ${isPassword ? 'pr-14' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            onClick={() => setVisible(value => !value)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted transition-colors hover:text-ink"
          >
            {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={descriptionId} className={`mt-2 text-xs leading-relaxed ${error ? 'text-accent-strong' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

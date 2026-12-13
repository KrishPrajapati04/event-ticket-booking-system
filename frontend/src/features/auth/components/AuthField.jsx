import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function AuthField({ name, label, type = 'text', hint, error, onChange, onInvalid, ...props }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const descriptionId = `${name}-description`;

  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-on-dark">{label}</label>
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
          className={`auth-input ${isPassword ? 'pr-14' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            onClick={() => setVisible(value => !value)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-muted transition-colors hover:text-accent-strong"
          >
            {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={descriptionId} className={`mt-2 text-xs leading-relaxed ${error ? 'text-danger-on-dark' : 'text-muted-on-dark'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

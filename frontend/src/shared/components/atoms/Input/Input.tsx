import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export function Input({ error, className = '', ...props }: InputProps) {
  return (
    <div className="w-full">
      <input
        className={`w-full rounded-md border bg-casino-bg px-3 py-2 text-casino-text outline-none transition focus:border-casino-gold ${error ? 'border-red-400' : 'border-casino-green/0'} ${className}`}
        {...props}
      />
      {error ? <p className="mt-1 text-xs text-red-300">{error}</p> : null}
    </div>
  );
}

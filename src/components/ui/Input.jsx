import { forwardRef } from 'react';

export const Input = forwardRef(({ label, error, helperText, className = '', containerClassName = '', ...props }, ref) => {
  return (
    <div className={`w-full ${containerClassName}`}>
      {label && (
        <label className="block text-xs font-medium text-brand-muted dark:text-brand-dark-muted uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}
      <input
        ref={ref}
        className={`w-full px-3.5 py-2.5 text-sm bg-white dark:bg-brand-dark-card text-brand-text dark:text-brand-bg border rounded-lg transition-colors placeholder:text-brand-muted/60 dark:placeholder:text-brand-dark-muted/60 focus:outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800 ${
          error
            ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
            : 'border-brand-border dark:border-brand-dark-border'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-500 font-medium">{error}</p>}
      {!error && helperText && <p className="mt-1 text-xs text-brand-muted dark:text-brand-dark-muted">{helperText}</p>}
    </div>
  );
});

Input.displayName = 'Input';

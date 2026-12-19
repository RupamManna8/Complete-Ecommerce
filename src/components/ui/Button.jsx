export const Button = ({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  fullWidth = false,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-[background-color,color,border-color,opacity,transform] duration-100 ease-out active:scale-[0.98] touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 select-none';

  const variants = {
    primary:
      'bg-brand-orange text-white hover:bg-brand-orange-hover active:bg-brand-orange shadow-sm',
    secondary:
      'bg-brand-dark text-white hover:bg-black active:bg-brand-dark dark:bg-brand-surface dark:text-brand-dark dark:hover:bg-brand-bg shadow-sm',
    outline:
      'border border-brand-border text-brand-text hover:bg-black/[0.03] active:bg-black/[0.06] dark:border-brand-dark-border dark:text-brand-bg dark:hover:bg-white/[0.04]',
    ghost:
      'text-brand-text hover:bg-black/[0.04] active:bg-black/[0.08] dark:text-brand-bg dark:hover:bg-white/[0.05]',
    danger:
      'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-sm',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-md gap-1.5',
    md: 'px-4 py-2 text-sm rounded-lg gap-2',
    lg: 'px-6 py-3 text-base rounded-lg gap-2.5',
    icon: 'p-2 rounded-lg',
  };

  const disabledStyles = 'opacity-40 cursor-not-allowed pointer-events-none active:scale-100';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      type={type}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${
        disabled ? disabledStyles : ''
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

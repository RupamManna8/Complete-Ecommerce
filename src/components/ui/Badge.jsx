export const Badge = ({
  children,
  variant = 'neutral',
  size = 'sm',
  className = '',
}) => {
  const variants = {
    neutral:
      'bg-black/[0.04] text-brand-text border-brand-border dark:bg-white/[0.06] dark:text-brand-bg dark:border-brand-dark-border',
    brand:
      'bg-brand-orange/10 text-brand-orange border-brand-orange/20 dark:bg-brand-orange/20 dark:text-brand-orange dark:border-brand-orange/30',
    lavender:
      'bg-brand-lavender/40 text-purple-900 border-brand-lavender dark:bg-brand-lavender/15 dark:text-purple-300 dark:border-brand-lavender/30',
    success:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40',
    warning:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40',
    danger:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase',
    md: 'px-2.5 py-1 text-xs font-medium tracking-wide',
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-mono ${variants[variant] || variants.neutral} ${sizes[size]} ${className}`}
    >
      {children}
    </span>
  );
};

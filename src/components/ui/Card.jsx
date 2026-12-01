import React from 'react';

export const Card = ({
  children,
  className = '',
  hover = false,
  variant = 'default',
  ...props
}) => {
  const variantStyles = {
    default: 'bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-sm',
    flat: 'bg-brand-bg dark:bg-brand-dark border border-brand-border dark:border-brand-dark-border',
    elevated: 'bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-md',
    ghost: 'bg-transparent border-none',
  };

  const hoverStyles = hover
    ? 'hover:border-brand-orange/40 dark:hover:border-brand-orange/40 hover:shadow-md transition-all duration-200 cursor-pointer'
    : 'transition-colors duration-200';

  return (
    <div
      className={`rounded-2xl overflow-hidden ${variantStyles[variant] || variantStyles.default} ${hoverStyles} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', ...props }) => {
  return (
    <div className={`p-6 pb-3 flex flex-col space-y-1.5 ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardTitle = ({ children, className = '', as: Component = 'h3', ...props }) => {
  return (
    <Component
      className={`font-heading text-lg font-bold text-brand-text dark:text-brand-bg tracking-tight ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
};

export const CardDescription = ({ children, className = '', ...props }) => {
  return (
    <p className={`text-xs text-brand-muted leading-relaxed ${className}`} {...props}>
      {children}
    </p>
  );
};

export const CardContent = ({ children, className = '', ...props }) => {
  return (
    <div className={`p-6 pt-0 ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardFooter = ({ children, className = '', ...props }) => {
  return (
    <div
      className={`p-6 pt-4 border-t border-brand-border/60 dark:border-brand-dark-border/60 flex items-center justify-between mt-auto ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;

import * as React from 'react';
import { cn } from '../../lib/utils';

// Main Card component
const Card = React.forwardRef(
  (
    { className, variant = 'default', shadow = true, rounded = 'xl', ...props },
    ref
  ) => {
    const variantClasses = {
      default: 'bg-white text-card-foreground border border-gray-200 dark:bg-gray-800 dark:border-gray-700',
      subtle: 'bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700',
      accent: 'bg-blue-50 dark:bg-blue-900 border border-blue-300 dark:border-blue-700',
    };

    return (
      <div
        ref={ref}
        className={cn(
          'transition-transform duration-200 hover:scale-[1.01] shadow-sm',
          shadow && 'shadow',
          `rounded-${rounded}`,
          variantClasses[variant],
          className
        )}
        {...props}
      />
    );
  }
);
Card.displayName = 'Card';

// Header
const CardHeader = ({ className, ...props }) => (
  <div className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />
);

// Title
const CardTitle = ({ className, ...props }) => (
  <h3
    className={cn(
      'text-2xl font-semibold leading-none tracking-tight dark:text-white text-black',
      className
    )}
    {...props}
  />
);

// Description
const CardDescription = ({ className, truncate = false, ...props }) => (
  <p
    className={cn(
      'text-sm text-muted-foreground',
      truncate && 'truncate',
      className
    )}
    {...props}
  />
);

// Content
const CardContent = ({ className, ...props }) => (
  <div className={cn('p-6 pt-0', className)} {...props} />
);

// Footer
const CardFooter = ({ className, ...props }) => (
  <div className={cn('flex items-center p-6 pt-0', className)} {...props} />
);

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
};

import * as React from 'react';
import { cn } from '../../utils/cn';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-lg border border-[#B69A68]/45 bg-white px-3 py-2 text-sm text-[#292B28] placeholder:text-[#8E897E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D18A36] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#354C46] dark:bg-[#0D1D1A] dark:text-[#EAE4D7] dark:placeholder:text-[#7D786E] dark:focus-visible:ring-[#D49B4B]',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn('text-sm font-medium leading-none text-[#3D403B] dark:text-[#D5CFC2]', className)}
      {...props}
    />
  )
);
Label.displayName = 'Label';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[84px] w-full rounded-lg border border-[#B69A68]/45 bg-white px-3 py-2 text-sm text-[#292B28] placeholder:text-[#8E897E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D18A36] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#354C46] dark:bg-[#0D1D1A] dark:text-[#EAE4D7] dark:placeholder:text-[#7D786E] dark:focus-visible:ring-[#D49B4B]',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-lg border border-[#B69A68]/45 bg-white px-3 py-2 text-sm text-[#292B28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D18A36] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#354C46] dark:bg-[#0D1D1A] dark:text-[#EAE4D7] dark:focus-visible:ring-[#D49B4B]',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
NativeSelect.displayName = 'NativeSelect';

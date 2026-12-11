import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D18A36] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 dark:focus-visible:ring-[#D49B4B] dark:focus-visible:ring-offset-[#0D1D1A] cursor-pointer active:scale-[0.99]',
  {
    variants: {
      variant: {
        default:
          'bg-[#173B35] text-[#F6F0E5] hover:bg-[#1E4D45] dark:bg-[#D49B4B] dark:text-[#0D1D1A] dark:hover:bg-[#E0AC60]',
        primary:
          'bg-[#173B35] text-[#FFFFFF] hover:bg-[#1E4D45] shadow-sm dark:bg-[#D49B4B] dark:text-[#0D1D1A] dark:hover:bg-[#E0AC60]',
        indigo:
          'bg-[#25345A] text-white hover:bg-[#2F4270] dark:bg-[#31477A] dark:hover:bg-[#3B5591]',
        destructive:
          'bg-[#A64F3C] text-white hover:bg-[#8E4131] dark:bg-[#B85A45] dark:hover:bg-[#A64F3C]',
        outline:
          'border border-[#B69A68]/45 bg-white text-[#292B28] hover:bg-[#FBF8F1] hover:border-[#B69A68] dark:border-[#354C46] dark:bg-[#132824] dark:text-[#EAE4D7] dark:hover:bg-[#1A3530]',
        secondary:
          'bg-[#EFE7D6] text-[#173B35] hover:bg-[#E6DBC4] dark:bg-[#1B3530] dark:text-[#EAE4D7] dark:hover:bg-[#23433D]',
        ghost:
          'text-[#52544E] hover:bg-[#EFE7D6]/70 hover:text-[#173B35] dark:text-[#B3ACA0] dark:hover:bg-[#1A3530] dark:hover:text-[#F6F0E5]',
        link: 'text-[#173B35] underline-offset-4 hover:underline dark:text-[#D49B4B]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-11 rounded-lg px-6 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

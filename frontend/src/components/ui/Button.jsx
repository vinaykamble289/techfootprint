import { forwardRef } from 'react'
import { cn } from '@/utils/cn'

/**
 * Button — primary interactive primitive
 *
 * variants: default | destructive | outline | secondary | ghost | link
 * sizes:    default | sm | lg | icon
 */

const variantStyles = {
  default:
    'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 active:bg-primary/80 active:scale-[0.98]',
  destructive:
    'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 active:bg-destructive/80 active:scale-[0.98]',
  outline:
    'border border-input bg-background shadow-xs hover:bg-secondary hover:text-foreground active:bg-secondary/80 active:scale-[0.98]',
  secondary:
    'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80 active:bg-secondary/60 active:scale-[0.98]',
  ghost:
    'hover:bg-secondary hover:text-foreground active:bg-secondary/60',
  link:
    'text-primary underline-offset-4 hover:underline p-0 h-auto font-normal',
}

const sizeStyles = {
  default: 'h-9 px-4 py-2 text-sm rounded-lg',
  sm:      'h-7 px-3 text-xs rounded-md gap-1.5',
  lg:      'h-11 px-6 text-sm rounded-xl',
  icon:    'h-9 w-9 rounded-lg',
  'icon-sm': 'h-7 w-7 rounded-md',
}

const Button = forwardRef(
  ({ className, variant = 'default', size = 'default', children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          // base
          'inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap',
          'transition-all duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:pointer-events-none disabled:opacity-40',
          'select-none',
          variantStyles[variant] ?? variantStyles.default,
          sizeStyles[size]   ?? sizeStyles.default,
          className,
        )}
        {...props}
      >
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'

export { Button }

import { forwardRef } from 'react'
import { cn } from '@/utils/cn'

/**
 * Input — form text input primitive
 * Matches height/radius to Button default (h-9).
 */
const Input = forwardRef(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type ?? 'text'}
    className={cn(
      // layout
      'flex h-9 w-full',
      // shape
      'rounded-lg',
      // color
      'border border-input bg-background text-foreground',
      'placeholder:text-muted-foreground',
      // spacing & text
      'px-3 py-2 text-sm',
      // file input reset
      'file:border-0 file:bg-transparent file:text-sm file:font-medium',
      // focus
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
      // states
      'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-secondary',
      'read-only:cursor-default read-only:bg-secondary/60',
      // transition (color handled globally; add border specifically)
      'transition-[border-color,box-shadow] duration-150',
      className,
    )}
    {...props}
  />
))
Input.displayName = 'Input'

/**
 * Textarea — same visual language as Input
 */
const Textarea = forwardRef(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[80px] w-full rounded-lg border border-input bg-background',
      'px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'resize-y transition-[border-color,box-shadow] duration-150',
      className,
    )}
    {...props}
  />
))
Textarea.displayName = 'Textarea'

/**
 * Select — native select with consistent styling
 */
const Select = forwardRef(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-9 w-full appearance-none rounded-lg border border-input bg-background',
      'px-3 py-2 text-sm text-foreground',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'cursor-pointer transition-[border-color,box-shadow] duration-150',
      // Custom caret via bg image
      "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239ca3af' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")] bg-no-repeat bg-[right_0.5rem_center] pr-9",
      className,
    )}
    {...props}
  >
    {children}
  </select>
))
Select.displayName = 'Select'

export { Input, Textarea, Select }

import { cn, getStatusLabel } from '../../utils/helpers'

export function Badge({ className, children, variant = 'default', ...props }) {
  const variants = {
    default: 'bg-bl-wash text-bl-primary-ink',
    rose: 'bg-bl-action/10 text-bl-primary-ink',
    sage: 'bg-bl-action/10 text-bl-primary-ink',
    butter: 'bg-bl-canvas text-bl-muted border border-bl-line/20',
  }

  return (
    <span className={cn('badge', variants[variant], className)} {...props}>
      {children}
    </span>
  )
}

export function StatusBadge({ status, className, ...props }) {
  const safeStatus = status || 'PENDIENTE'

  return (
    <span data-reading-state={safeStatus} className={cn('badge state-tone', className)} {...props}>
      {getStatusLabel(safeStatus)}
    </span>
  )
}

export function GenreBadge({ children, className, ...props }) {
  return (
    <Badge variant="default" className={cn('text-xs px-2 py-0.5', className)} {...props}>
      {children}
    </Badge>
  )
}

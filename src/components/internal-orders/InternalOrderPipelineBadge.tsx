import type { InternalPipelineStatus } from '@/lib/internal-orders/types';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { pipelineStatusStyle } from '@/lib/internal-orders/pipeline-styles';
import { cn } from '@/lib/utils';
import {
  CheckCircle2,
  Palette,
  Printer,
  Truck,
  type LucideIcon,
} from 'lucide-react';

const PIPELINE_ICONS: Record<InternalPipelineStatus, LucideIcon> = {
  confirmed: CheckCircle2,
  design_ready: Palette,
  printed: Printer,
  dispatched: Truck,
};

export function InternalOrderPipelineBadge({
  status,
  size = 'sm',
  showIcon = true,
  className,
}: {
  status: InternalPipelineStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}) {
  const label = internalOrderLabels.pipeline[status];
  const styles = pipelineStatusStyle(status);
  const Icon = PIPELINE_ICONS[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide whitespace-nowrap',
        styles.badge,
        size === 'sm' && 'rounded-full px-2.5 py-0.5 text-[11px]',
        size === 'md' && 'rounded-lg px-3 py-1 text-xs',
        size === 'lg' && 'rounded-xl px-4 py-2 text-sm shadow-sm',
        className,
      )}
    >
      {showIcon ? <Icon className={cn(size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5')} aria-hidden /> : null}
      {label}
    </span>
  );
}
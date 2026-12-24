import { internalOrderLabels } from './labels';
import type { InternalPipelineStatus } from './types';

export function formatActivityAction(
  action: string,
  detail: Record<string, unknown>,
): string {
  if (action === 'pipeline_status_changed') {
    const status = detail.pipelineStatus as InternalPipelineStatus | undefined;
    if (status && internalOrderLabels.pipeline[status]) {
      return `Статус: ${internalOrderLabels.pipeline[status]}`;
    }
    return 'Променет статус на нарачката';
  }
  if (action === 'order_submitted') {
    return 'Нарачката е потврдена';
  }
  if (action === 'order_updated') {
    return 'Нарачката е уредена';
  }
  if (action === 'design_status_changed') {
    return 'Променет дизајн на ставка';
  }
  if (action === 'production_updated') {
    return 'Ажурирано производство';
  }
  if (action === 'order_packed') {
    return 'Спакувана';
  }
  if (action === 'manual_serial_updated') {
    const serial = detail.manualSerial;
    if (serial === null || serial === undefined) {
      return 'Отстранет реден број';
    }
    return `Реден број: ${String(serial)}`;
  }
  return action;
}
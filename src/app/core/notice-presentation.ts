import type { NoticeAttachment, NoticeItem, NoticeKind, NoticeStatus } from './notice.model';
import { NOTICE_KIND_OPTIONS } from './notice.constants';

export type StatusTone = 'info' | 'warning' | 'neutral' | 'success' | 'danger';

export function kindLabel(kind: NoticeKind): string {
  return NOTICE_KIND_OPTIONS.find((option) => option.id === kind)?.label ?? '';
}

export function statusLabel(status: NoticeStatus): string {
  if (status === 'draft') return '草稿';
  if (status === 'pending') return '待審核';
  if (status === 'approved') return '已上架';
  if (status === 'rejected') return '已退回';
  return '已下架';
}

export function statusTone(status: NoticeStatus): StatusTone {
  if (status === 'draft') return 'info';
  if (status === 'pending') return 'warning';
  if (status === 'approved') return 'success';
  if (status === 'rejected') return 'danger';
  return 'neutral';
}

export function applicantLabel(item: NoticeItem): string {
  return item.appliedBy?.trim() || '—';
}

export function reviewerLabel(item: NoticeItem): string {
  const name = item.reviewedBy?.trim() ?? '';
  if (name && name !== '—') return name;
  if (item.status === 'pending') return '尚未審核';
  return name || '—';
}

export function attachmentLabel(attachment: NoticeAttachment): string {
  return attachment.displayName?.trim() || attachment.name;
}

export function shownDate(value: string): string {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return `${year}年${Number(month)}月${Number(day)}日`;
}

import type { NoticeItem, NoticeQuery } from './notice.model';

export function matchesNoticeQuery(item: NoticeItem, query: NoticeQuery): boolean {
  if (query.audience && item.audience !== query.audience) return false;
  if (query.unit && item.unit !== query.unit) return false;
  const title = query.title.trim();
  if (title && !item.title.includes(title)) return false;
  return true;
}

export function matchesKeyword(item: NoticeItem, keyword: string): boolean {
  const text = keyword.trim();
  if (!text) return true;
  const values = [
    item.title,
    item.documentNo,
    item.unit,
    item.audience,
    item.appliedBy ?? '',
    item.reviewedBy ?? '',
    String(item.serial),
  ];
  return values.some((value) => value.includes(text));
}

export function uniqueNames(values: string[]): string[] {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right, 'zh-Hant'));
}

export function sortNotices(items: NoticeItem[]): NoticeItem[] {
  return items.sort((left, right) =>
    right.publishedOn.localeCompare(left.publishedOn) || right.serial - left.serial,
  );
}

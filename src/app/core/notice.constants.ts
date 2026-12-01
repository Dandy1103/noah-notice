import type { NoticeKind } from './notice.model';

export const NOTICE_ATTACHMENT_TYPES = [
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'png', 'jpg', 'jpeg', 'gif', 'webp',
] as const;

export const NOTICE_ATTACHMENT_LIMIT = 5;
export const NOTICE_ATTACHMENT_NAME_LIMIT = 250;
export const NOTICE_ATTACHMENT_URL_LIMIT = 1_500_000;
export const NOTICE_ATTACHMENT_ACCEPT = NOTICE_ATTACHMENT_TYPES.map((type) => `.${type}`).join(',');

export const NOTICE_AUDIENCES = ['全體同仁', '人資', '工程部', '業務部', '財務', '主管'] as const;

export const NOTICE_KIND_OPTIONS: { id: NoticeKind; label: string }[] = [
  { id: 'company', label: '營運公告' },
  { id: 'event', label: '活動' },
  { id: 'people', label: '人事' },
  { id: 'policy', label: '制度' },
];

export const NOTICE_KIND_PATHS: Record<NoticeKind, string> = {
  company: 'operations',
  event: 'events',
  people: 'people',
  policy: 'policy',
};

export type NoticeKind = 'company' | 'event' | 'people' | 'policy';

export type NoticeStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'withdrawn';

export interface NoticeAttachment {
  name: string;
  url: string;
  displayName?: string;
}

export interface NoticeItem {
  id: string;
  serial: number;
  documentNo: string;
  kind: NoticeKind;
  status: NoticeStatus;
  title: string;
  audience: string;
  unit: string;
  publishedOn: string;
  listedOn: string;
  endsOn: string;
  body: string;
  attachments?: NoticeAttachment[];
  rejectReason?: string;
  appliedBy?: string;
  reviewedBy?: string;
  reviewedOn?: string;
  withdrawnOn?: string;
  owned?: boolean;
  onShelf?: boolean;
}

export interface NoticeDraft {
  kind: NoticeKind;
  title: string;
  audience: string;
  body: string;
  attachments: NoticeAttachment[];
}

export interface NoticeQuery {
  audience: string;
  unit: string;
  title: string;
}

export interface NoticeEmployee {
  name: string;
  unit: string;
  canManage: boolean;
}

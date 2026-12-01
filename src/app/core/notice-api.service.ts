import { Injectable } from '@angular/core';
import type { NoticeDraft, NoticeEmployee, NoticeItem } from './notice.model';

export type NoticeManagementView = 'manage' | 'reviews';
export type NoticeAction = 'submit' | 'recall' | 'approve' | 'reject' | 'withdraw';
const NETWORK_ERROR_STATUS = 0;

export interface NoticeSnapshot {
  notices: NoticeItem[];
  employee: NoticeEmployee;
  csrfToken: string;
}

export interface NoticeRequestFailure {
  ok: false;
  status: number;
}

export interface NoticeLoadSuccess {
  ok: true;
  snapshot: NoticeSnapshot;
}

export type NoticeLoadResult = NoticeLoadSuccess | NoticeRequestFailure;

export interface NoticeMutationSuccess {
  ok: true;
  item: NoticeItem | null;
}

export type NoticeMutationResult = NoticeMutationSuccess | NoticeRequestFailure;

@Injectable({ providedIn: 'root' })
export class NoticeApiService {
  loadNoticeSnapshot(view: NoticeManagementView | undefined, signal: AbortSignal): Promise<NoticeLoadResult> {
    const query = view ? `?view=${encodeURIComponent(view)}` : '';
    return this.fetchNoticeSnapshot(`/api/notices${query}`, signal);
  }

  createNotice(
    draft: NoticeDraft,
    csrfToken: string,
    signal: AbortSignal,
  ): Promise<NoticeMutationResult> {
    return this.sendNoticeRequestWithBody('/api/notices', 'POST', draft, csrfToken, signal);
  }

  updateNotice(
    id: string,
    draft: NoticeDraft,
    csrfToken: string,
    signal: AbortSignal,
  ): Promise<NoticeMutationResult> {
    return this.sendNoticeRequestWithBody(`/api/notices/${encodeURIComponent(id)}`, 'PUT', draft, csrfToken, signal);
  }

  deleteNotice(id: string, csrfToken: string, signal: AbortSignal): Promise<NoticeMutationResult> {
    return this.sendDeleteNotice(`/api/notices/${encodeURIComponent(id)}`, csrfToken, signal);
  }

  submitNoticeForReview(id: string, csrfToken: string, signal: AbortSignal): Promise<NoticeMutationResult> {
    return this.sendNoticeAction(id, 'submit', undefined, csrfToken, signal);
  }

  recallNoticeApplication(id: string, csrfToken: string, signal: AbortSignal): Promise<NoticeMutationResult> {
    return this.sendNoticeAction(id, 'recall', undefined, csrfToken, signal);
  }

  approveNotice(id: string, csrfToken: string, signal: AbortSignal): Promise<NoticeMutationResult> {
    return this.sendNoticeAction(id, 'approve', undefined, csrfToken, signal);
  }

  rejectNotice(id: string, reason: string | undefined, csrfToken: string, signal: AbortSignal): Promise<NoticeMutationResult> {
    return this.sendNoticeAction(id, 'reject', reason === undefined ? undefined : { reason }, csrfToken, signal);
  }

  withdrawNotice(id: string, csrfToken: string, signal: AbortSignal): Promise<NoticeMutationResult> {
    return this.sendNoticeAction(id, 'withdraw', undefined, csrfToken, signal);
  }

  private sendNoticeAction(
    id: string,
    action: NoticeAction,
    payload: { reason: string } | undefined,
    csrfToken: string,
    signal: AbortSignal,
  ): Promise<NoticeMutationResult> {
    return this.sendNoticeRequestWithBody(
      `/api/notices/${encodeURIComponent(id)}/${action}`,
      'POST',
      payload,
      csrfToken,
      signal,
    );
  }

  private async fetchNoticeSnapshot(url: string, signal: AbortSignal): Promise<NoticeLoadResult> {
    try {
      const response = await fetch(url, { cache: 'no-store', signal });
      if (!response.ok) return { ok: false, status: response.status };
      return { ok: true, snapshot: await response.json() as NoticeSnapshot };
    } catch {
      return { ok: false, status: NETWORK_ERROR_STATUS };
    }
  }

  private async sendNoticeRequestWithBody(
    url: string,
    method: 'POST' | 'PUT',
    body: NoticeDraft | { reason: string } | undefined,
    csrfToken: string,
    signal: AbortSignal,
  ): Promise<NoticeMutationResult> {
    try {
      const response = await this.sendNoticeRequest(url, method, body, csrfToken, signal);
      if (!response.ok) return { ok: false, status: response.status };
      return { ok: true, item: await response.json() as NoticeItem };
    } catch {
      return { ok: false, status: NETWORK_ERROR_STATUS };
    }
  }

  private async sendDeleteNotice(
    url: string,
    csrfToken: string,
    signal: AbortSignal,
  ): Promise<NoticeMutationResult> {
    try {
      const response = await this.sendNoticeRequest(url, 'DELETE', undefined, csrfToken, signal);
      if (!response.ok) return { ok: false, status: response.status };
      return { ok: true, item: null };
    } catch {
      return { ok: false, status: NETWORK_ERROR_STATUS };
    }
  }

  private sendNoticeRequest(
    url: string,
    method: 'POST' | 'PUT' | 'DELETE',
    body: NoticeDraft | { reason: string } | undefined,
    csrfToken: string,
    signal: AbortSignal,
  ): Promise<Response> {
    return fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': csrfToken,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  }

}

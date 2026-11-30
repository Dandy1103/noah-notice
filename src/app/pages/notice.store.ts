import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { OperationLoadingService } from '@dandy1103/common';
import {
  NoticeApiService,
  type NoticeMutationResult,
  type NoticeAction,
  type NoticeManagementView,
} from './notice-api.service';
import type {
  NoticeDraft,
  NoticeEmployee,
  NoticeItem,
} from './notice.model';
import { sortNotices } from './notice-query';

type NoticeView = 'default' | 'management';
type NoticeLoadState = 'loading' | 'ready' | 'login' | 'forbidden' | 'error';

export interface NoticeOperationSuccess {
  success: true;
}

export interface NoticeOperationFailure {
  success: false;
  message: string;
}

export type NoticeOperationResult = NoticeOperationSuccess | NoticeOperationFailure;

@Injectable({ providedIn: 'root' })
export class NoticeStore {
  private readonly abortController = new AbortController();
  private readonly api = inject(NoticeApiService);
  readonly loading = inject(OperationLoadingService).create(this.abortController.signal);
  private readonly defaultItems = signal<NoticeItem[]>([]);
  private readonly managementItems = signal<NoticeItem[]>([]);
  private readonly activeView = signal<NoticeView>('default');
  private readonly employee = signal<NoticeEmployee | null>(null);
  private readonly state = signal<NoticeLoadState>('loading');
  private readonly pending = signal(false);
  private defaultReady = false;
  private managementReady = false;
  private csrfToken = '';
  private requestedView?: NoticeManagementView;
  private loadSequence = 0;

  readonly notices = computed(() =>
    this.activeView() === 'management' ? this.managementItems() : this.defaultItems(),
  );
  readonly account = this.employee.asReadonly();
  readonly loadState = this.state.asReadonly();
  readonly saving = this.pending.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.abortController.abort());
  }

  setNoticeView(view?: NoticeManagementView): void {
    const wanted: NoticeView = view ? 'management' : 'default';
    this.activeView.set(wanted);
  }

  loadNoticeView(view?: NoticeManagementView): Promise<boolean> {
    const ready = view ? this.managementReady : this.defaultReady;
    if (this.state() === 'ready' && ready) {
      this.requestedView = view;
      this.loadSequence++;
      return Promise.resolve(true);
    }
    return this.loadNoticeData(view);
  }

  retryNoticeLoad(): Promise<boolean> {
    return this.loadNoticeData(this.requestedView);
  }

  private async loadNoticeData(view?: NoticeManagementView): Promise<boolean> {
    const loadId = ++this.loadSequence;
    this.requestedView = view;
    if (this.state() !== 'ready') this.state.set('loading');
    const result = await this.api.loadNoticeSnapshot(view, this.abortController.signal);
    if (loadId !== this.loadSequence || this.abortController.signal.aborted) return false;
    if (!result.ok) {
      this.setLoadError(result.status);
      return false;
    }
    if (view) {
      this.managementItems.set(result.snapshot.notices);
      this.managementReady = true;
    } else {
      this.defaultItems.set(result.snapshot.notices);
      this.defaultReady = true;
    }
    this.employee.set(result.snapshot.employee);
    this.csrfToken = result.snapshot.csrfToken;
    this.state.set('ready');
    return true;
  }

  findNotice(id: string): NoticeItem | undefined {
    return this.notices().find((item) => item.id === id);
  }

  saveNotice(draft: NoticeDraft, id: string): Promise<NoticeOperationResult> {
    if (id) {
      return this.runNoticeMutation(() =>
        this.api.updateNotice(id, draft, this.csrfToken, this.abortController.signal),
      );
    }
    return this.runNoticeMutation(() =>
      this.api.createNotice(draft, this.csrfToken, this.abortController.signal),
    );
  }

  changeNoticeStatus(
    id: string,
    action: NoticeAction,
    reason?: string,
  ): Promise<NoticeOperationResult> {
    switch (action) {
      case 'submit':
        return this.runNoticeMutation(() =>
          this.api.submitNoticeForReview(id, this.csrfToken, this.abortController.signal),
        );
      case 'recall':
        return this.runNoticeMutation(() =>
          this.api.recallNoticeApplication(id, this.csrfToken, this.abortController.signal),
        );
      case 'approve':
        return this.runNoticeMutation(() =>
          this.api.approveNotice(id, this.csrfToken, this.abortController.signal),
        );
      case 'reject':
        return this.runNoticeMutation(() =>
          this.api.rejectNotice(id, reason, this.csrfToken, this.abortController.signal),
        );
      case 'withdraw':
        return this.runNoticeMutation(() =>
          this.api.withdrawNotice(id, this.csrfToken, this.abortController.signal),
        );
    }
  }

  deleteNoticeApplication(id: string): Promise<NoticeOperationResult> {
    return this.runNoticeMutation(
      () => this.api.deleteNotice(id, this.csrfToken, this.abortController.signal),
      id,
    );
  }

  private async runNoticeMutation(
    request: () => Promise<NoticeMutationResult>,
    removedId?: string,
  ): Promise<NoticeOperationResult> {
    if (this.saving()) return { success: false, message: '操作進行中，請稍候。' };
    this.pending.set(true);
    try {
      return await this.loading.run(async () => {
        const result = await request();
        if (!result.ok) {
          if (result.status === 401) this.state.set('login');
          return { success: false, message: this.mutationErrorMessage(result.status) };
        }
        if (result.item) {
          this.updateNoticeItems(result.item);
        } else if (removedId) {
          this.removeNoticeFromLists(removedId);
        }
        return { success: true };
      });
    } finally {
      this.pending.set(false);
    }
  }

  private setLoadError(status: number): void {
    if (status === 401) {
      this.state.set('login');
      return;
    }
    if (status === 403) {
      this.state.set('forbidden');
      return;
    }
    this.state.set('error');
  }

  private mutationErrorMessage(status: number): string {
    if (status === 403) return '無法執行這項操作。請重新整理後再試一次。';
    if (status === 409) return '公告狀態已變更。請重新整理後再試一次。';
    if (status === 400) return '資料格式有誤。請檢查欄位內容後再試一次。';
    return '無法確認公告是否已儲存。請重新整理確認狀態。';
  }

  private updateNoticeItems(saved: NoticeItem): void {
    this.defaultItems.update((items) => sortNotices([saved, ...items.filter((item) => item.id !== saved.id)]));
    if (saved.status === 'draft') {
      this.managementItems.update((items) => items.filter((item) => item.id !== saved.id));
      return;
    }
    this.managementItems.update((items) => sortNotices([saved, ...items.filter((item) => item.id !== saved.id)]));
  }

  private removeNoticeFromLists(id: string): void {
    this.defaultItems.update((items) => items.filter((item) => item.id !== id));
    this.managementItems.update((items) => items.filter((item) => item.id !== id));
  }
}

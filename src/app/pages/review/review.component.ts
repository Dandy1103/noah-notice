import { NoahButtonComponent, NoahInputComponent, NoahPageHeadingComponent, NoahSegmentedControlComponent, NoahTableComponent, NoahTableDetailComponent, NoahTableDetailToggleComponent } from '@dandy1103/ui';
import { Component, computed, inject, signal } from '@angular/core';
import { ToastService } from '@dandy1103/common';
import { applicantLabel, kindLabel, reviewerLabel, shownDate, statusLabel, statusTone } from '../../core/notice-presentation';
import { matchesKeyword } from '../../core/notice-query';
import type { NoticeItem } from '../../core/notice.model';
import { NoticeStore } from '../../core/notice.store';
import { NoticeDetailComponent } from '../notice-detail/notice-detail.component';
import { createNoticePaginationState } from '../../core/notice-pagination.state';

@Component({
  selector: 'app-review',
  standalone: true,
  imports: [NoahTableComponent, NoahButtonComponent, NoahPageHeadingComponent, NoahSegmentedControlComponent, NoahInputComponent, NoahTableDetailComponent, NoticeDetailComponent, NoahTableDetailToggleComponent],
  templateUrl: './review.component.html',
})
export class ReviewComponent {
  private readonly store = inject(NoticeStore);
  private readonly toast = inject(ToastService);

  constructor() {
    this.store.setNoticeView('reviews');
  }

  readonly kindLabel = kindLabel;
  readonly statusLabel = statusLabel;
  readonly statusTone = statusTone;
  readonly applicantLabel = applicantLabel;
  readonly reviewerLabel = reviewerLabel;
  readonly shownDate = shownDate;
  readonly view = signal<'pending' | 'processed'>('pending');
  readonly viewOptions = [
    { value: 'pending', label: '待審理案件' },
    { value: 'processed', label: '已審理案件' },
  ] as const;
  readonly filterText = signal('');
  readonly opened = signal<NoticeItem | null>(null);
  readonly rejectingId = signal<string | null>(null);
  readonly reason = signal('');
  readonly reasonError = signal(false);
  readonly saving = this.store.saving;
  readonly account = this.store.account;
  readonly applications = computed(() => this.store.notices()
    .filter((item) => this.view() === 'pending'
      ? item.status === 'pending'
      : item.status === 'approved' || item.status === 'rejected' || item.status === 'withdrawn')
    .sort(byReviewQueue));
  readonly notices = computed(() => this.applications().filter((item) => matchesKeyword(item, this.filterText())));
  readonly emptyText = computed(() => this.applications().length === 0 ? '目前沒有申請。' : '找不到符合的申請。');
  readonly pagination = createNoticePaginationState(this.notices);
  get portalHome(): string {
    return '/portal';
  }

  readInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  updateKeywordFilter(event: Event): void {
    this.filterText.set(this.readInputValue(event));
    this.pagination.goToPage(1);
  }

  setReviewView(view: string): void {
    if (view !== 'pending' && view !== 'processed') return;
    this.view.set(view);
    this.pagination.goToPage(1);
    this.opened.set(null);
    this.cancelReject();
  }

  toggleNoticeDetail(id: string): void {
    const item = this.store.findNotice(id);
    if (!item) return;
    this.opened.update((opened) => opened?.id === id ? null : item);
    this.cancelReject();
  }

  startReject(id: string): void {
    this.rejectingId.set(id);
    this.reason.set('');
    this.reasonError.set(false);
  }

  cancelReject(): void {
    this.rejectingId.set(null);
    this.reason.set('');
    this.reasonError.set(false);
  }

  confirmReject(id: string): void {
    const reason = this.reason().trim();
    if (!reason) {
      this.reasonError.set(true);
      return;
    }
    this.decline(id, reason);
  }

  async agree(id: string): Promise<void> {
    const result = await this.store.changeNoticeStatus(id, 'approve');
    if (!result.success) {
      this.toast.showError('操作失敗', result.message);
      return;
    }
    this.closeIfOpen(id);
    this.pagination.goToPage(this.pagination.page());
    this.toast.showSuccess('審核完成');
  }

  async decline(id: string, reason: string): Promise<void> {
    const result = await this.store.changeNoticeStatus(id, 'reject', reason);
    if (!result.success) {
      this.toast.showError('操作失敗', result.message);
      return;
    }
    this.closeIfOpen(id);
    this.pagination.goToPage(this.pagination.page());
    this.toast.showSuccess('退件完成');
  }

  closeReviewDetailOnPageChange(): void {
    this.opened.set(null);
    this.cancelReject();
  }

  handleReviewPageChange(page: number): void {
    this.pagination.goToPage(page);
    this.closeReviewDetailOnPageChange();
  }

  private closeIfOpen(id: string): void {
    if (this.opened()?.id === id) this.opened.set(null);
    this.cancelReject();
  }
}

function byReviewQueue(left: NoticeItem, right: NoticeItem): number {
  const rank = left.status === 'pending' ? 0 : 1;
  const other = right.status === 'pending' ? 0 : 1;
  if (rank !== other) return rank - other;
  return right.publishedOn.localeCompare(left.publishedOn);
}

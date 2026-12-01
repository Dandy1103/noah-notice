import { NoahButtonComponent, NoahDialogComponent, NoahInputComponent, NoahPageHeadingComponent, NoahSelectComponent, NoahTableComponent, NoahTableDetailComponent, NoahTableDetailToggleComponent } from '@dandy1103/ui';
import { Component, computed, inject, signal } from '@angular/core';
import { createConfirmation, ToastService } from '@dandy1103/common';
import { kindLabel, shownDate, statusLabel, statusTone } from '../../core/notice-presentation';
import { matchesKeyword, matchesNoticeQuery, uniqueNames } from '../../core/notice-query';
import type { NoticeItem } from '../../core/notice.model';
import { NoticeStore } from '../../core/notice.store';
import { NoticeDetailComponent } from '../notice-detail/notice-detail.component';
import { createNoticePaginationState } from '../../core/notice-pagination.state';


@Component({
  selector: 'app-manage',
  standalone: true,
  imports: [NoahTableComponent, NoahButtonComponent, NoahDialogComponent, NoahPageHeadingComponent, NoahInputComponent, NoahSelectComponent, NoahTableDetailComponent, NoticeDetailComponent, NoahTableDetailToggleComponent],
  templateUrl: './manage.component.html',
})
export class ManageComponent {
  private readonly store = inject(NoticeStore);
  private readonly toast = inject(ToastService);

  constructor() {
    this.store.setNoticeView('manage');
  }

  readonly kindLabel = kindLabel;
  readonly statusLabel = statusLabel;
  readonly statusTone = statusTone;
  readonly shownDate = shownDate;
  readonly confirmation = createConfirmation<{ title: string }>();
  readonly saving = this.store.saving;
  readonly opened = signal<NoticeItem | null>(null);
  readonly account = this.store.account;
  readonly audiencePick = signal('');
  readonly unitPick = signal('');
  readonly titlePick = signal('');
  readonly audience = signal('');
  readonly unit = signal('');
  readonly titleQuery = signal('');
  readonly filterText = signal('');
  readonly listed = computed(() => this.store.notices().filter((item) => item.status === 'approved' || item.status === 'withdrawn'));
  readonly audienceChoices = computed(() => uniqueNames(this.listed().map((item) => item.audience))
    .map((value) => ({ value, label: value })));
  readonly unitChoices = computed(() => uniqueNames(this.listed().map((item) => item.unit))
    .map((value) => ({ value, label: value })));
  readonly notices = computed(() => this.listed().filter((item) => {
    const matched = matchesNoticeQuery(item, {
      audience: this.audience(),
      unit: this.unit(),
      title: this.titleQuery(),
    });
    return matched && matchesKeyword(item, this.filterText());
  }));
  readonly emptyText = computed(() => this.listed().length === 0 ? '目前沒有公告。' : '找不到符合的公告。');
  readonly pagination = createNoticePaginationState(this.notices);
  get portalHome(): string {
    return '/portal';
  }

  readInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  applyManagementSearch(event: Event): void {
    event.preventDefault();
    this.audience.set(this.audiencePick());
    this.unit.set(this.unitPick());
    this.titleQuery.set(this.titlePick().trim());
    this.pagination.goToPage(1);
    this.confirmation.cancel();
  }

  clearManagementSearch(): void {
    this.audiencePick.set('');
    this.unitPick.set('');
    this.titlePick.set('');
    this.audience.set('');
    this.unit.set('');
    this.titleQuery.set('');
    this.pagination.goToPage(1);
    this.confirmation.cancel();
  }

  updateKeywordFilter(event: Event): void {
    this.filterText.set(this.readInputValue(event));
    this.pagination.goToPage(1);
    this.confirmation.cancel();
  }

  toggleNoticeDetail(id: string): void {
    const item = this.store.findNotice(id);
    if (item) this.opened.update((opened) => opened?.id === id ? null : item);
  }

  askWithdraw(item: NoticeItem): void {
    this.confirmation.open({ title: item.title }, () => this.withdraw(item.id));
  }

  private async withdraw(id: string): Promise<void> {
    const result = await this.store.changeNoticeStatus(id, 'withdraw');
    if (!result.success) {
      this.toast.showError('操作失敗', result.message);
      return;
    }
    this.toast.showSuccess('下架成功');
  }

  closeNoticeDetailOnPageChange(): void {
    this.confirmation.cancel();
  }

  handleManagementPageChange(page: number): void {
    this.pagination.goToPage(page);
    this.closeNoticeDetailOnPageChange();
  }
}

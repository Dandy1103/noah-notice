import { Signal, computed, signal } from '@angular/core';
import { PAGE_SIZE } from '@dandy1103/common';
import type { NoticeItem } from './notice.model';

export interface NoticePaginationState {
  page: Signal<number>;
  pageCount: Signal<number>;
  pageRows: Signal<NoticeItem[]>;
  blankRows: Signal<number[]>;
  goToPage: (page: number) => void;
  goToRow: (index: number) => void;
}

export function createNoticePaginationState(notices: Signal<NoticeItem[]>): NoticePaginationState {
  const selectedPage = signal(1);
  const pageCount = computed(() => Math.max(1, Math.ceil(notices().length / PAGE_SIZE)));
  const page = computed(() => Math.min(selectedPage(), pageCount()));
  const pageRows = computed(() => {
    const start = (page() - 1) * PAGE_SIZE;
    return notices().slice(start, start + PAGE_SIZE);
  });
  const blankRows = computed(() => Array.from({ length: PAGE_SIZE - pageRows().length }, (_, index) => index));

  function goToPage(next: number): void {
    selectedPage.set(Math.min(Math.max(next, 1), pageCount()));
  }

  function goToRow(index: number): void {
    goToPage(Math.floor(index / PAGE_SIZE) + 1);
  }

  return { page, pageCount, pageRows, blankRows, goToPage, goToRow };
}

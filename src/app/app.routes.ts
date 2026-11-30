import { inject } from '@angular/core';
import type { ResolveFn, Routes } from '@angular/router';
import { createNoahRemoteRoutes } from '@dandy1103/ui';
import { createSessionCheck, sendToLogin } from '@dandy1103/common';
import { NoticeStore } from './pages/notice.store';
import { ListComponent } from './pages/list/list.component';
import { ManageComponent } from './pages/manage/manage.component';
import { PublishComponent } from './pages/publish/publish.component';
import { ReviewComponent } from './pages/review/review.component';
import type { NoticeManagementView } from './pages/notice-api.service';

export const signedIn = createSessionCheck({ reuseResult: true, redirectOnNetworkError: true });

function createNoticeRouteLoader(view?: NoticeManagementView): ResolveFn<boolean> {
  return () => {
    const store = inject(NoticeStore);
    return store.loading.run(() => store.loadNoticeView(view));
  };
}

const loadDefaultNoticeData = createNoticeRouteLoader();

const routes: Routes = [
  { path: '', canActivate: [signedIn], children: [
    { path: '', pathMatch: 'full', redirectTo: 'operations' },
    { path: 'operations', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent, data: { kind: 'company' } },
    { path: 'operations/:id', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent, data: { kind: 'company' } },
    { path: 'events', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent, data: { kind: 'event' } },
    { path: 'events/:id', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent, data: { kind: 'event' } },
    { path: 'people', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent, data: { kind: 'people' } },
    { path: 'people/:id', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent, data: { kind: 'people' } },
    { path: 'policy', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent, data: { kind: 'policy' } },
    { path: 'policy/:id', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent, data: { kind: 'policy' } },
    { path: 'reviews', resolve: { loaded: createNoticeRouteLoader('reviews') }, component: ReviewComponent },
    { path: 'manage', resolve: { loaded: createNoticeRouteLoader('manage') }, component: ManageComponent },
    { path: 'publish', resolve: { loaded: loadDefaultNoticeData }, component: PublishComponent },
    { path: 'notice', pathMatch: 'full', redirectTo: 'operations' },
    { path: 'notice/:id', resolve: { loaded: loadDefaultNoticeData }, component: ListComponent },
    { path: '**', redirectTo: 'operations' },
  ]},
];

export const remoteRoutes = createNoahRemoteRoutes(routes, () => {
  const store = inject(NoticeStore);
  return {
    state: store.loadState,
    forbiddenMessage: '你沒有權限查看此公告管理頁面。',
    errorMessage: '公告載入失敗。',
    signIn: sendToLogin,
    retry: () => { void store.loading.run(() => store.retryNoticeLoad()); },
  };
});

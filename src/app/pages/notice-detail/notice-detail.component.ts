import { Component, Input, signal } from '@angular/core';
import {
  NoahAttachmentListComponent,
  NoahAttachmentPreviewComponent,
  NoahTableDetailContentComponent,
  type NoahAttachmentPreviewMode,
  type NoahAttachmentPreviewRequest,
} from '@dandy1103/ui';
import {
  NoahOfficePreviewComponent,
  NoahPdfPreviewComponent,
  NoahWordPreviewComponent,
  type OfficePreviewFormat,
} from '@dandy1103/ui/document-preview';
import { attachmentLabel } from '../../core/notice-presentation';
import type { NoticeAttachment, NoticeItem } from '../../core/notice.model';

type DocumentFormat = 'pdf' | 'doc' | 'docx' | OfficePreviewFormat;
type PreviewFormat = 'image' | DocumentFormat;

@Component({
  selector: 'app-notice-detail',
  standalone: true,
  imports: [
    NoahTableDetailContentComponent,
    NoahAttachmentListComponent,
    NoahAttachmentPreviewComponent,
    NoahOfficePreviewComponent,
    NoahPdfPreviewComponent,
    NoahWordPreviewComponent,
  ],
  templateUrl: './notice-detail.component.html',
})
export class NoticeDetailComponent {
  @Input({ required: true }) notice!: NoticeItem;
  @Input() reference?: 'application' | 'document';
  readonly attachmentLabel = attachmentLabel;
  readonly preview = signal<{ attachment: NoticeAttachment; format: PreviewFormat; trigger: HTMLButtonElement } | null>(null);

  get referenceText(): string | undefined {
    if (this.reference === 'application') return `申請編號：${this.notice.serial}`;
    if (this.reference === 'document' && this.notice.documentNo) return `文號：${this.notice.documentNo}`;
    return undefined;
  }

  private documentFormat(attachment: NoticeAttachment): DocumentFormat | undefined {
    return attachment.name.toLowerCase().match(/\.(pdf|docx?|xlsx?|pptx?)$/)?.[1] as DocumentFormat | undefined;
  }

  private isImage(attachment: NoticeAttachment): boolean {
    return /\.(?:png|jpe?g|gif|webp)$/i.test(attachment.name);
  }

  readonly previewMode = (attachment: NoticeAttachment): NoahAttachmentPreviewMode => {
    if (this.isImage(attachment)) return 'image';
    if (this.documentFormat(attachment)) return 'document';
    return undefined;
  };

  openPreview({ attachment, trigger }: NoahAttachmentPreviewRequest<NoticeAttachment>): void {
    if (this.preview()) return;
    const format = this.documentFormat(attachment) ?? (this.isImage(attachment) ? 'image' : undefined);
    if (format) this.preview.set({ attachment, format, trigger });
  }
}

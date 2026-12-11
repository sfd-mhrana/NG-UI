import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, computed, contentChild, contentChildren, input, OnDestroy, output, signal, TemplateRef } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ButtonComponent } from '../button/button.component';
import { ProgressbarComponent } from '../progressbar/progressbar.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';
import { FTemplateDirective } from '../shared/ftemplate.directive';

export type FileUploadMode = 'advanced' | 'basic';
export type FileUploadItemStatus = 'pending' | 'uploading' | 'done' | 'error';

export interface UploadItem {
  file: File;
  objectUrl: string | null;
  progress: number;
  status: FileUploadItemStatus;
}

export interface FileSelectEvent { files: File[]; currentFiles: File[]; }
export interface FileRemoveEvent { file: File; }
export interface FileErrorEvent { file: File; reason: 'size' | 'count' | 'upload'; message?: string; }
export interface FileUploadEvent { files: File[]; response?: unknown; }
export interface FileProgressEvent { file: File; progress: number; }
export interface FileUploadHandlerEvent { files: File[]; }
export interface FileUploadContentContext {
  $implicit: File[];
  files: File[];
  items: UploadItem[];
  disabled: boolean;
  removeFile: (file: File) => void;
  clear: () => void;
}

@Component({
  selector: 'f-fileupload',
  imports: [NgTemplateOutlet, UiIconComponent, ButtonComponent, ProgressbarComponent],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    @if (mode() === 'advanced') {
      <div class="flex flex-wrap items-center gap-2 mb-3">
        <f-button
          [label]="chooseLabel()"
          [icon]="chooseIcon()"
          [disabled]="disabled() || isChooseDisabled()"
          (onClick)="chooseFileInput.click()"
        ></f-button>
        @if (!auto() && showUploadButton()) {
          <f-button
            [label]="uploadLabel()"
            [icon]="uploadIcon()"
            severity="secondary"
            [disabled]="disabled() || !files().length || isFileLimitExceeded() || uploading()"
            (onClick)="upload()"
          ></f-button>
        }
        @if (!auto() && showCancelButton()) {
          <f-button
            [label]="cancelLabel()"
            [icon]="cancelIcon()"
            severity="secondary"
            [disabled]="disabled() || !files().length || uploading()"
            (onClick)="clear()"
          ></f-button>
        }
        <input #chooseFileInput type="file"
          class="hidden"
          [accept]="accept()"
          [multiple]="multiple()"
          [disabled]="disabled() || isChooseDisabled()"
          (change)="onFileChange($event)"
        />
      </div>

      @if (contentTpl(); as tpl) {
        <div
          [class.opacity-50]="disabled()"
          [attr.aria-disabled]="disabled() ? 'true' : null"
          (dragover)="onDragOver($event)"
          (dragleave)="onDragLeave()"
          (drop)="onDrop($event)"
        >
          <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="contentContext()" />
        </div>
      } @else {
        <div
          class="border-2 border-dashed rounded-lg p-8 text-center transition-colors"
          [class]="isDragging() ? 'border-primary bg-primary/5' : 'border-(--f-content-border-color) hover:border-primary/60 hover:bg-(--f-content-hover-background)'"
          [class.opacity-50]="disabled()"
          [class.pointer-events-none]="disabled()"
          [attr.aria-disabled]="disabled() ? 'true' : null"
          (dragover)="onDragOver($event)"
          (dragleave)="onDragLeave()"
          (drop)="onDrop($event)"
        >
          <div class="flex flex-col items-center gap-2">
            <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <ui-icon [name]="chooseIcon()" class="text-primary text-xl"></ui-icon>
            </div>
            <div>
              <p class="text-sm font-medium text-(--f-text-color)">{{ dragDropLabel() }}</p>
              <p class="text-xs text-(--f-text-muted-color) mt-0.5">{{ dragDropHintLabel() }}</p>
            </div>
          </div>
        </div>

        @if (items().length) {
          <div class="mt-5 space-y-1.5 text-left">
            @for (item of items(); track item.file) {
              <div class="flex items-center gap-3 py-2 px-3 bg-(--f-content-hover-background) border border-(--f-content-border-color) rounded-lg">
                @if (item.objectUrl) {
                  <img [src]="item.objectUrl" [alt]="item.file.name" [style.width.px]="previewWidth()" [style.height.px]="previewWidth()" class="rounded-md object-cover shrink-0" />
                } @else {
                  <ui-icon name="file" class="text-(--f-text-muted-color) shrink-0 text-lg"></ui-icon>
                }
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="flex-1 truncate text-sm text-(--f-text-color)">{{ item.file.name }}</span>
                    <span class="text-xs text-(--f-text-muted-color) shrink-0">{{ formatSize(item.file.size) }}</span>
                  </div>
                  @if (item.status === 'uploading' || item.status === 'done') {
                    <f-progressbar
                      [value]="item.progress"
                      [showValue]="false"
                      [severity]="item.status === 'done' ? 'success' : null"
                      styleClass="mt-1"
                    ></f-progressbar>
                  }
                </div>
                @if (item.status === 'done') {
                  <ui-icon name="check-circle" class="text-green-500 shrink-0 text-sm"></ui-icon>
                } @else if (item.status === 'error') {
                  <ui-icon name="exclamation-circle" class="text-red-500 shrink-0 text-sm"></ui-icon>
                }
                <button type="button"
                  class="inline-flex items-center justify-center text-(--f-text-muted-color) hover:text-red-500 transition-colors shrink-0 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  [disabled]="disabled() || item.status === 'uploading'"
                  [attr.aria-label]="removeLabel()"
                  (click)="removeFile(item.file)">
                  <ui-icon name="times" class="text-xs"></ui-icon>
                </button>
              </div>
            }
          </div>
        }
      }
    } @else {
      <div class="flex items-center gap-3">
        <f-button
          [label]="basicButtonLabel()"
          [icon]="chooseIcon()"
          [disabled]="disabled()"
          (onClick)="onBasicClick(basicFileInput)"
        ></f-button>
        <input #basicFileInput type="file"
          class="hidden"
          [accept]="accept()"
          [multiple]="multiple()"
          [disabled]="disabled()"
          (change)="onFileChange($event)"
        />
        @if (!auto() && files().length) {
          <span class="text-sm text-(--f-text-muted-color) truncate">{{ files()[0].name }}</span>
        }
      </div>
    }
  `,
})
export class FileUploadComponent implements OnDestroy {
  readonly name = input<string>('');
  readonly accept = input<string>('');
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly auto = input(false, { transform: booleanAttribute });
  readonly maxFileSize = input<number | null>(null);
  readonly fileLimit = input<number | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  readonly url = input<string>('');
  readonly headers = input<Record<string, string> | null>(null);
  readonly customUpload = input(false, { transform: booleanAttribute });
  readonly showUploadButton = input(true, { transform: booleanAttribute });
  readonly showCancelButton = input(true, { transform: booleanAttribute });
  readonly chooseLabel = input<string>('Choose Files');
  readonly uploadLabel = input<string>('Upload');
  readonly cancelLabel = input<string>('Cancel');
  readonly removeLabel = input<string>('Remove');
  readonly dragDropLabel = input<string>('Drag & drop files here');
  readonly dragDropHintLabel = input<string>('or use the choose button above');

  readonly contentRef = contentChild<TemplateRef<FileUploadContentContext>>('content');
  readonly fTemplates = contentChildren(FTemplateDirective);
  readonly contentTpl = computed<TemplateRef<FileUploadContentContext> | null>(
    () => this.contentRef() ?? this.fTemplates().find(t => t.fTemplate() === 'content')?.templateRef ?? null,
  );
  readonly contentContext = computed<FileUploadContentContext>(() => ({
    $implicit: this.files(),
    files: this.files(),
    items: this.items(),
    disabled: this.disabled(),
    removeFile: (file: File) => this.removeFile(file),
    clear: () => this.clear(),
  }));
  readonly chooseIcon = input<string>('upload');
  readonly uploadIcon = input<string>('upload');
  readonly cancelIcon = input<string>('times');
  readonly previewWidth = input<number>(48);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly mode = input<FileUploadMode>('advanced');

  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  readonly onSelect = output<FileSelectEvent>();
  readonly onRemove = output<FileRemoveEvent>();
  readonly onClear = output<void>();
  readonly onError = output<FileErrorEvent[]>();
  readonly onUpload = output<FileUploadEvent>();
  readonly onProgress = output<FileProgressEvent>();
  readonly uploadHandler = output<FileUploadHandlerEvent>();

  private readonly _items = signal<UploadItem[]>([]);
  readonly items = this._items.asReadonly();
  readonly files = computed(() => this._items().map((i) => i.file));

  private readonly _isDragging = signal(false);
  readonly isDragging = this._isDragging.asReadonly();

  private readonly _uploading = signal(false);
  readonly uploading = this._uploading.asReadonly();

  readonly isFileLimitExceeded = computed(() => {
    const limit = this.fileLimit();
    return limit != null && limit < this.files().length;
  });

  readonly isChooseDisabled = computed(() => {
    const limit = this.fileLimit();
    return limit != null && limit <= this.files().length;
  });

  readonly basicButtonLabel = computed(() => {
    if (this.auto() || !this.files().length) return this.chooseLabel();
    return this.uploadLabel();
  });

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    if (!this.disabled()) this._isDragging.set(true);
  }

  onDragLeave(): void {
    this._isDragging.set(false);
  }

  onFileChange(e: Event): void {
    if (this.disabled()) return;
    const input = e.target as HTMLInputElement;
    this.acceptIncoming(Array.from(input.files ?? []));
    input.value = '';
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this._isDragging.set(false);
    if (this.disabled()) return;
    this.acceptIncoming(Array.from(e.dataTransfer?.files ?? []));
  }

  onBasicClick(input: HTMLInputElement): void {
    if (!this.auto() && this.files().length) {
      this.upload();
    } else {
      input.click();
    }
  }

  private acceptIncoming(incoming: File[]): void {
    const maxSize = this.maxFileSize();
    const limit = this.fileLimit();
    const errors: FileErrorEvent[] = [];

    let candidates = incoming;
    if (maxSize != null) {
      candidates = candidates.filter((f) => {
        const ok = f.size <= maxSize;
        if (!ok) errors.push({ file: f, reason: 'size' });
        return ok;
      });
    }

    const existingCount = this.multiple() ? this._items().length : 0;
    if (limit != null && existingCount + candidates.length > limit) {
      const room = Math.max(0, limit - existingCount);
      const rejected = candidates.slice(room);
      candidates = candidates.slice(0, room);
      for (const f of rejected) errors.push({ file: f, reason: 'count' });
    }

    if (errors.length) this.onError.emit(errors);
    if (!candidates.length) return;

    const newItems: UploadItem[] = candidates.map((file) => ({
      file,
      objectUrl: this.isImage(file) ? URL.createObjectURL(file) : null,
      progress: 0,
      status: 'pending',
    }));

    if (this.multiple()) {
      this._items.update((items) => [...items, ...newItems]);
    } else {
      this.revokeItemUrls(this._items());
      this._items.set(newItems);
    }

    const current = this._items().map((i) => i.file);
    this.onSelect.emit({ files: candidates, currentFiles: current });

    if (this.auto() && !this.disabled()) this.upload();
  }

  private isImage(file: File): boolean {
    return /^image\//.test(file.type);
  }

  private revokeItemUrls(items: UploadItem[]): void {
    for (const item of items) {
      if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
    }
  }

  private updateItem(file: File, patch: Partial<UploadItem>): void {
    this._items.update((items) => items.map((i) => (i.file === file ? { ...i, ...patch } : i)));
  }

  private checkUploadFinished(): void {
    if (this._items().every((i) => i.status !== 'uploading')) {
      this._uploading.set(false);
    }
  }

  removeFile(file: File): void {
    const item = this._items().find((i) => i.file === file);
    if (item?.objectUrl) URL.revokeObjectURL(item.objectUrl);
    this._items.update((items) => items.filter((i) => i.file !== file));
    this.onRemove.emit({ file });
  }

  clear(): void {
    this.revokeItemUrls(this._items());
    this._items.set([]);
    this.onClear.emit();
  }

  upload(): void {
    if (!this.files().length || this.disabled()) return;
    if (this.customUpload()) {
      this.uploadHandler.emit({ files: this.files() });
      return;
    }
    if (!this.url()) return;
    this.uploadWithXhr();
  }

  reportProgress(file: File, progress: number): void {
    this.updateItem(file, { status: 'uploading', progress });
    this.onProgress.emit({ file, progress });
  }

  reportSuccess(file: File): void {
    this.updateItem(file, { status: 'done', progress: 100 });
    this.onUpload.emit({ files: [file] });
    this.checkUploadFinished();
  }

  reportError(file: File, message?: string): void {
    this.updateItem(file, { status: 'error', progress: 0 });
    this.onError.emit([{ file, reason: 'upload', message }]);
    this.checkUploadFinished();
  }

  private uploadWithXhr(): void {
    const targetUrl = this.url();
    const items = this._items().filter((i) => i.status === 'pending' || i.status === 'error');
    if (!items.length) return;

    this._uploading.set(true);
    for (const item of items) {
      this.updateItem(item.file, { status: 'uploading', progress: 0 });

      const formData = new FormData();
      formData.append(this.name() || 'file', item.file, item.file.name);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', targetUrl, true);
      const hdrs = this.headers();
      if (hdrs) {
        for (const [k, v] of Object.entries(hdrs)) xhr.setRequestHeader(k, v);
      }
      xhr.upload.addEventListener('progress', (e) => {
        if (!e.lengthComputable) return;
        const pct = Math.round((e.loaded / e.total) * 100);
        this.updateItem(item.file, { progress: pct });
        this.onProgress.emit({ file: item.file, progress: pct });
      });
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          this.updateItem(item.file, { status: 'done', progress: 100 });
          this.onUpload.emit({ files: [item.file], response: xhr.response });
        } else {
          this.updateItem(item.file, { status: 'error', progress: 0 });
          this.onError.emit([{ file: item.file, reason: 'upload', message: xhr.statusText }]);
        }
        this.checkUploadFinished();
      });
      xhr.addEventListener('error', () => {
        this.updateItem(item.file, { status: 'error', progress: 0 });
        this.onError.emit([{ file: item.file, reason: 'upload', message: 'Network error' }]);
        this.checkUploadFinished();
      });
      xhr.send(formData);
    }
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  ngOnDestroy(): void {
    this.revokeItemUrls(this._items());
  }
}

import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  SecurityContext,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';

interface EditorCommand {
  cmd: string;
  icon: string;
  label: string;
  value?: string;
}

export interface EditorTextChangeEvent {
  htmlValue: string | null;
  textValue: string;
  source: 'user' | 'api';
}

export interface EditorSelectionChangeEvent {
  isCollapsed: boolean;
  text: string;
  source: 'user' | 'api';
}

const TOOLBAR: EditorCommand[] = [
  { cmd: 'bold', icon: 'bold', label: 'Bold' },
  { cmd: 'italic', icon: 'italic', label: 'Italic' },
  { cmd: 'underline', icon: 'underline', label: 'Underline' },
  { cmd: 'insertUnorderedList', icon: 'list', label: 'Bullet list' },
  { cmd: 'insertOrderedList', icon: 'list-ordered', label: 'Numbered list' },
  { cmd: 'formatBlock', icon: 'quote', label: 'Quote', value: 'blockquote' },
  { cmd: 'removeFormat', icon: 'eraser', label: 'Clear formatting' },
];

@Component({
  selector: 'f-editor',
  imports: [UiIconComponent, NgTemplateOutlet],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => EditorComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  styles: [`
    .f-editor-content:empty::before {
      content: attr(data-placeholder);
      color: var(--f-form-field-placeholder-color);
      pointer-events: none;
    }
  `],
  template: `
    <div class="border border-(--f-content-border-color) rounded-lg overflow-hidden bg-(--f-content-background)">
      <div class="flex items-center gap-1 px-2 py-1.5 border-b border-(--f-content-border-color) bg-(--f-content-hover-background)/60">
        @if (toolbarTemplate()) {
          <ng-container [ngTemplateOutlet]="toolbarTemplate()"></ng-container>
        } @else {
          @for (btn of visibleToolbar(); track btn.cmd) {
            <button
              type="button"
              [attr.title]="btn.label"
              [disabled]="isReadonly()"
              class="w-8 h-8 flex items-center justify-center rounded-md text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) hover:text-(--f-text-color) transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              (mousedown)="$event.preventDefault()"
              (click)="exec(btn)"
            >
              <ui-icon [name]="btn.icon" class="text-sm"></ui-icon>
            </button>
          }
        }
      </div>
      <div
        #editable
        class="f-editor-content min-h-[10rem] max-h-[24rem] overflow-y-auto p-3 text-sm text-(--f-text-color) focus:outline-none prose prose-sm max-w-none"
        [attr.contenteditable]="isReadonly() ? null : true"
        [attr.data-placeholder]="placeholder()"
        (input)="onInput()"
        (blur)="onTouched()"
        (keyup)="emitSelectionChange('user')"
        (mouseup)="emitSelectionChange('user')"
      ></div>
      @if (showCount()) {
        <div class="flex justify-end gap-3 px-3 py-1.5 text-xs text-(--f-text-muted-color) border-t border-(--f-content-border-color)">
          <span>{{ wordCount() }} words</span>
          <span>{{ characterCount() }} characters</span>
        </div>
      }
    </div>
  `,
})
export class EditorComponent implements ControlValueAccessor {
  private readonly _document = inject(DOCUMENT);
  private readonly _sanitizer = inject(DomSanitizer);
  readonly editable = viewChild.required<ElementRef<HTMLElement>>('editable');

  readonly placeholder = input<string>('');
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly formats = input<string[] | null>(null);
  readonly showCount = input(false, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onTextChange = output<EditorTextChangeEvent>();
  readonly onSelectionChange = output<EditorSelectionChangeEvent>();

  readonly toolbarTemplate = contentChild<TemplateRef<unknown>>('toolbar');

  readonly visibleToolbar = computed(() => {
    const allow = this.formats();
    return allow?.length ? TOOLBAR.filter((btn) => allow.includes(btn.cmd)) : TOOLBAR;
  });

  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  private readonly _formDisabled = signal(false);
  readonly isReadonly = computed(() => this.readonly() || this._formDisabled());

  private readonly _text = signal('');
  readonly characterCount = computed(() => this._text().length);
  readonly wordCount = computed(() => {
    const trimmed = this._text().trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  });

  private _onChange: (v: string) => void = () => {};
  private _onTouched: () => void = () => {};

  exec(btn: EditorCommand): void {
    if (this.isReadonly()) return;
    this._document.execCommand(btn.cmd, false, btn.value);
    this.editable().nativeElement.focus();
    this.onInput();
  }

  onInput(): void {
    const el = this.editable().nativeElement;
    const html = el.innerHTML;
    const text = el.textContent ?? '';
    this._text.set(text);
    this._onChange(html);
    this.onTextChange.emit({
      htmlValue: html === '<br>' ? null : html,
      textValue: text.trim(),
      source: 'user',
    });
  }

  emitSelectionChange(source: 'user' | 'api'): void {
    const sel = this._document.getSelection();
    if (!sel) return;
    this.onSelectionChange.emit({ isCollapsed: sel.isCollapsed, text: sel.toString(), source });
  }

  onTouched(): void {
    this._onTouched();
  }

  writeValue(v: string): void {
    const el = this.editable().nativeElement;
    const html = this._sanitizer.sanitize(SecurityContext.HTML, v ?? '') ?? '';
    el.innerHTML = html;
    this._text.set(el.textContent ?? '');
  }
  registerOnChange(fn: (v: string) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void {
    this._formDisabled.set(isDisabled);
  }
}

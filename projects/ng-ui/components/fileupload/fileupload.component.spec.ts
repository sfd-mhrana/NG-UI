import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { FileUploadComponent } from './fileupload.component';

function makeFile(name: string, size: number, type = 'text/plain'): File {
    return new File([new Uint8Array(size)], name, { type });
}

describe('FileUploadComponent', () => {
    let fixture: ComponentFixture<FileUploadComponent>;
    let component: FileUploadComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [FileUploadComponent] });
        fixture = TestBed.createComponent(FileUploadComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('multiple', true);
        fixture.detectChanges();
    });

    function fileInputChangeEvent(files: File[]): Event {
        const input = document.createElement('input');
        Object.defineProperty(input, 'files', { value: files });
        return { target: input, preventDefault: () => { } } as unknown as Event;
    }

    it('should add selected files and emit onSelect', () => {
        const selected: {
            files: File[];
        }[] = [];
        component.onSelect.subscribe((e) => selected.push(e));
        const file = makeFile('a.txt', 10);

        component.onFileChange(fileInputChangeEvent([file]));

        expect(component.files()).toEqual([file]);
        expect(selected[0].files).toEqual([file]);
    });

    it('should reject files larger than maxFileSize and emit an error', () => {
        fixture.componentRef.setInput('maxFileSize', 100);
        fixture.detectChanges();
        const errors: unknown[] = [];
        component.onError.subscribe((e) => errors.push(e));
        const tooBig = makeFile('big.txt', 200);

        component.onFileChange(fileInputChangeEvent([tooBig]));

        expect(component.files()).toEqual([]);
        expect(errors).toEqual([[{ file: tooBig, reason: 'size' }]]);
    });

    it('should reject files beyond fileLimit and keep only the allowed slice', () => {
        fixture.componentRef.setInput('fileLimit', 1);
        fixture.detectChanges();
        const errors: unknown[][] = [];
        component.onError.subscribe((e) => errors.push(e));
        const f1 = makeFile('a.txt', 5);
        const f2 = makeFile('b.txt', 5);

        component.onFileChange(fileInputChangeEvent([f1, f2]));

        expect(component.files()).toEqual([f1]);
        expect(errors[0]).toEqual([{ file: f2, reason: 'count' }]);
    });

    it('should remove a file and emit onRemove', () => {
        const file = makeFile('a.txt', 5);
        component.onFileChange(fileInputChangeEvent([file]));
        const removed: {
            file: File;
        }[] = [];
        component.onRemove.subscribe((e) => removed.push(e));

        component.removeFile(file);

        expect(component.files()).toEqual([]);
        expect(removed).toEqual([{ file }]);
    });

    it('should disable per-file remove buttons and keep files while the component is disabled', () => {
        const file = makeFile('a.txt', 5);
        component.onFileChange(fileInputChangeEvent([file]));
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();

        const removeBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Remove"]');
        expect(removeBtn.disabled).toBe(true);
        removeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

        expect(component.files()).toEqual([file]);
    });

    it('should label per-file remove buttons with removeLabel', () => {
        component.onFileChange(fileInputChangeEvent([makeFile('a.txt', 5)]));
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button[aria-label="Remove"]')).toBeTruthy();

        fixture.componentRef.setInput('removeLabel', 'Entfernen');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button[aria-label="Entfernen"]')).toBeTruthy();
    });

    it('should clear all files and emit onClear', () => {
        component.onFileChange(fileInputChangeEvent([makeFile('a.txt', 5)]));
        const cleared: void[] = [];
        component.onClear.subscribe(() => cleared.push(undefined));

        component.clear();

        expect(component.files()).toEqual([]);
        expect(cleared.length).toBe(1);
    });

    it('should delegate to uploadHandler when customUpload is true', () => {
        fixture.componentRef.setInput('customUpload', true);
        fixture.detectChanges();
        const file = makeFile('a.txt', 5);
        component.onFileChange(fileInputChangeEvent([file]));
        const handled: {
            files: File[];
        }[] = [];
        component.uploadHandler.subscribe((e) => handled.push(e));

        component.upload();

        expect(handled).toEqual([{ files: [file] }]);
    });

    it('should not upload when there are no files', () => {
        const handled: unknown[] = [];
        component.uploadHandler.subscribe((e) => handled.push(e));
        fixture.componentRef.setInput('customUpload', true);
        fixture.detectChanges();
        component.upload();
        expect(handled.length).toBe(0);
    });

    it('should render localizable drop-zone labels with English defaults', () => {
        const text = (): string => fixture.nativeElement.textContent;
        expect(text()).toContain('Drag & drop files here');
        expect(text()).toContain('or use the choose button above');

        fixture.componentRef.setInput('dragDropLabel', 'Dateien hier ablegen');
        fixture.componentRef.setInput('dragDropHintLabel', 'oder oben auswählen');
        fixture.detectChanges();
        expect(text()).toContain('Dateien hier ablegen');
        expect(text()).toContain('oder oben auswählen');
    });

    it('should format byte sizes as B/KB/MB', () => {
        expect(component.formatSize(500)).toBe('500 B');
        expect(component.formatSize(2048)).toBe('2.0 KB');
        expect(component.formatSize(5 * 1024 * 1024)).toBe('5.0 MB');
    });

    it('should track drag state on dragover/dragleave/drop', () => {
        const dragoverEvent = { preventDefault: () => { } } as DragEvent;
        component.onDragOver(dragoverEvent);
        expect(component.isDragging()).toBe(true);

        component.onDragLeave();
        expect(component.isDragging()).toBe(false);
    });

    it('should accept dropped files via onDrop', () => {
        const file = makeFile('dropped.txt', 5);
        const dropEvent = {
            preventDefault: () => { },
            dataTransfer: { files: [file] },
        } as unknown as DragEvent;

        component.onDrop(dropEvent);

        expect(component.files()).toEqual([file]);
    });
});

@Component({
    imports: [FileUploadComponent, FTemplateDirective],
    template: `
      <f-fileupload id="ref" [multiple]="true" [disabled]="disabled()">
        <ng-template #content let-files let-removeFile="removeFile" let-clear="clear" let-disabled="disabled">
          <div class="custom-list" [attr.data-disabled]="disabled">
            @for (file of files; track file.name) {
              <button type="button" class="custom-remove" (click)="removeFile(file)">{{ file.name }}</button>
            } @empty {
              <p class="custom-empty">Nothing yet</p>
            }
            <button type="button" class="custom-clear" (click)="clear()">clear</button>
          </div>
        </ng-template>
      </f-fileupload>
      <f-fileupload id="named">
        <ng-template fTemplate="content" let-files><p class="named-count">{{ files.length }}</p></ng-template>
      </f-fileupload>
    `,
})
class ContentTemplateHostComponent {
    readonly disabled = signal(false);
}

describe('FileUploadComponent content template', () => {
    let fixture: ComponentFixture<ContentTemplateHostComponent>;
    let upload: FileUploadComponent;
    let el: HTMLElement;

    function fileInputChangeEvent(files: File[]): Event {
        const input = document.createElement('input');
        Object.defineProperty(input, 'files', { value: files });
        return { target: input, preventDefault: () => { } } as unknown as Event;
    }

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ContentTemplateHostComponent] });
        fixture = TestBed.createComponent(ContentTemplateHostComponent);
        fixture.detectChanges();
        el = fixture.nativeElement;
        upload = fixture.debugElement.children[0].componentInstance as FileUploadComponent;
    });

    it('should replace the default drop zone and file list with the #content template', () => {
        const refHost = el.querySelector('#ref')!;
        expect(refHost.querySelector('.custom-empty')?.textContent).toBe('Nothing yet');
        expect(refHost.textContent).not.toContain('Drag & drop files here');

        upload.onFileChange(fileInputChangeEvent([makeFile('a.txt', 1), makeFile('b.txt', 1)]));
        fixture.detectChanges();

        expect(Array.from(refHost.querySelectorAll('.custom-remove')).map(b => b.textContent)).toEqual(['a.txt', 'b.txt']);
        expect(refHost.querySelector('button[aria-label="Remove"]')).toBeNull();
    });

    it('should expose removeFile and clear through the template context', () => {
        const removed: File[] = [];
        let cleared = 0;
        upload.onRemove.subscribe(e => removed.push(e.file));
        upload.onClear.subscribe(() => cleared++);
        const a = makeFile('a.txt', 1);
        upload.onFileChange(fileInputChangeEvent([a, makeFile('b.txt', 1)]));
        fixture.detectChanges();

        el.querySelector<HTMLButtonElement>('#ref .custom-remove')!.click();
        fixture.detectChanges();
        expect(removed).toEqual([a]);
        expect(upload.files().map(f => f.name)).toEqual(['b.txt']);

        el.querySelector<HTMLButtonElement>('#ref .custom-clear')!.click();
        fixture.detectChanges();
        expect(cleared).toBe(1);
        expect(upload.files()).toEqual([]);
    });

    it('should expose the disabled state and block template clicks while disabled', () => {
        upload.onFileChange(fileInputChangeEvent([makeFile('a.txt', 1)]));
        fixture.componentInstance.disabled.set(true);
        fixture.detectChanges();

        expect(el.querySelector('#ref .custom-list')!.getAttribute('data-disabled')).toBe('true');
        el.querySelector<HTMLButtonElement>('#ref .custom-remove')!.click();
        expect(upload.files().length).toBe(1);
    });

    it('should keep accepting dropped files when a content template is used', () => {
        const wrapper = el.querySelector<HTMLElement>('#ref .custom-list')!.parentElement!;
        const drop = new Event('drop', { bubbles: true, cancelable: true });
        Object.defineProperty(drop, 'dataTransfer', { value: { files: [makeFile('dropped.txt', 1)] } });
        wrapper.dispatchEvent(drop);
        expect(upload.files().map(f => f.name)).toEqual(['dropped.txt']);
    });

    it('should resolve the content template from fTemplate="content" as well', () => {
        expect(el.querySelector('#named .named-count')?.textContent).toBe('0');
    });
});

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SortIconComponent, SortableColumnDirective } from './sort-icon.component';
import { TableComponent } from './table.component';

@Component({
  imports: [SortIconComponent, SortableColumnDirective, TableComponent],
  template: `
    <f-table [value]="rows">
      <ng-template #header>
        <tr>
          <th fSortableColumn="name">Name<f-sorticon field="name" /></th>
        </tr>
      </ng-template>
    </f-table>
  `,
})
class TestHostComponent {
  rows = [{ name: 'B' }, { name: 'A' }];
}

describe('SortIconComponent and SortableColumnDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  function th(): HTMLElement {
    return fixture.nativeElement.querySelector('th');
  }

  function table(): TableComponent {
    return fixture.debugElement.query((n) => n.componentInstance instanceof TableComponent).componentInstance;
  }

  it('should mark aria-sort none before any sort has been applied', () => {
    expect(th().getAttribute('aria-sort')).toBe('none');
  });

  it('should sort ascending on click and mark aria-sort ascending', () => {
    th().click();
    fixture.detectChanges();
    expect(table().sortField()).toBe('name');
    expect(table().sortOrder()).toBe(1);
    expect(th().getAttribute('aria-sort')).toBe('ascending');
  });

  it('should toggle to descending on a second click', () => {
    th().click();
    th().click();
    fixture.detectChanges();
    expect(table().sortOrder()).toBe(-1);
    expect(th().getAttribute('aria-sort')).toBe('descending');
  });

  it('should sort via Enter/Space keydown as well', () => {
    th().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(table().sortField()).toBe('name');
  });

  it('should reflect direction in the sort icon component', () => {
    const iconDebug = fixture.debugElement.query((n) => n.componentInstance instanceof SortIconComponent);
    const icon: SortIconComponent = iconDebug.componentInstance;
    expect(icon.direction()).toBe(0);
    th().click();
    fixture.detectChanges();
    expect(icon.direction()).toBe(1);
  });
});

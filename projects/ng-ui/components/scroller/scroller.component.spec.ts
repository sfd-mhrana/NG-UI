import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScrollerComponent } from './scroller.component';

describe('ScrollerComponent', () => {
  let fixture: ComponentFixture<ScrollerComponent<number>>;
  let component: ScrollerComponent<number>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ScrollerComponent] });
    fixture = TestBed.createComponent(ScrollerComponent<number>);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('items', Array.from({ length: 100 }, (_, i) => i));
    fixture.componentRef.setInput('itemSize', 40);
    fixture.detectChanges();
  });

  it('should compute the total scrollable size from item count and size', () => {
    expect(component.totalSize()).toBe(4000);
  });

  it('should render only a windowed slice of visible items', () => {
    expect(component.visibleItems().length).toBeLessThan(100);
  });

  it('should shift the visible window forward as scrollPos advances via onScroll', () => {
    const before = component.startIndex();
    component.onScroll({ target: { scrollTop: 2000, clientHeight: 300 } } as unknown as Event);
    expect(component.startIndex()).toBeGreaterThan(before);
  });

  it('should emit onScrollIndexChange only when the visible window actually shifts', () => {
    const events: unknown[] = [];
    component.onScrollIndexChange.subscribe((e) => events.push(e));
    component.onScroll({ target: { scrollTop: 2000, clientHeight: 300 } } as unknown as Event);
    component.onScroll({ target: { scrollTop: 2000, clientHeight: 300 } } as unknown as Event);
    expect(events.length).toBe(1);
  });

  it('should emit onLazyLoad when scrolled to the end in lazy mode', () => {
    fixture.componentRef.setInput('lazy', true);
    fixture.detectChanges();
    const events: unknown[] = [];
    component.onLazyLoad.subscribe((e) => events.push(e));
    component.onScroll({ target: { scrollTop: 3800, clientHeight: 300 } } as unknown as Event);
    fixture.detectChanges();
    expect(events.length).toBeGreaterThan(0);
  });

  it('should compute absolute item offsets for the vertical orientation', () => {
    const style = component.itemStyle(0);
    expect(style['top']).toBe(`${component.startIndex() * 40}px`);
  });

  it('should use left/width offsets for the horizontal orientation', () => {
    fixture.componentRef.setInput('orientation', 'horizontal');
    fixture.detectChanges();
    const style = component.itemStyle(0);
    expect(style['left']).toBeDefined();
    expect(style['width']).toBe('40px');
  });
});

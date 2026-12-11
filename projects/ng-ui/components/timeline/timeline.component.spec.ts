import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TimelineComponent } from './timeline.component';

interface Event {
    id: number;
    status: string;
}

describe('TimelineComponent', () => {
    let fixture: ComponentFixture<TimelineComponent<Event>>;
    let component: TimelineComponent<Event>;

    const value: Event[] = [
        { id: 1, status: 'Ordered' },
        { id: 2, status: 'Shipped' },
        { id: 3, status: 'Delivered' },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TimelineComponent] });
        fixture = TestBed.createComponent<TimelineComponent<Event>>(TimelineComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', value);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should render a marker dot for each value entry by default', () => {
        const dots = fixture.nativeElement.querySelectorAll('.rounded-full.bg-primary');
        expect(dots.length).toBe(3);
    });

    it('should apply hostClass with the block layout and styleClass', () => {
        fixture.componentRef.setInput('styleClass', 'my-class');
        fixture.detectChanges();
        expect(component.hostClass()).toContain('block');
        expect(component.hostClass()).toContain('my-class');
    });

    it('should place content after the marker when align is left (default)', () => {
        expect(component.afterMarker(0)).toBe(true);
        expect(component.beforeMarker(0)).toBe(false);
    });

    it('should place content before the marker when align is right', () => {
        fixture.componentRef.setInput('align', 'right');
        fixture.detectChanges();
        expect(component.beforeMarker(0)).toBe(true);
        expect(component.afterMarker(0)).toBe(false);
    });

    it('should alternate before/after per index when align is alternate', () => {
        fixture.componentRef.setInput('align', 'alternate');
        fixture.detectChanges();
        expect(component.afterMarker(0)).toBe(true);
        expect(component.beforeMarker(1)).toBe(true);
        expect(component.afterMarker(2)).toBe(true);
    });

    it('should never mark before/after when layout is horizontal', () => {
        fixture.componentRef.setInput('layout', 'horizontal');
        fixture.detectChanges();
        expect(component.beforeMarker(0)).toBe(false);
        expect(component.afterMarker(0)).toBe(false);
    });

    it('should resolve getKey using dataKey', () => {
        fixture.componentRef.setInput('dataKey', 'id');
        fixture.detectChanges();
        expect(component.getKey(value[1])).toBe(2);
    });

    it('should return undefined from getKey when dataKey is not set', () => {
        expect(component.getKey(value[0])).toBeUndefined();
    });
});

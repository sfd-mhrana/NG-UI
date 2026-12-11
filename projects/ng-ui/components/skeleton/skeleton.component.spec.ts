import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SkeletonComponent } from './skeleton.component';

describe('SkeletonComponent', () => {
    let fixture: ComponentFixture<SkeletonComponent>;
    let component: SkeletonComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [SkeletonComponent] });
        fixture = TestBed.createComponent(SkeletonComponent);
        component = fixture.componentInstance;
    });

    it('should default to a 100% x 1rem rounded rectangle', () => {
        fixture.detectChanges();
        expect(component.hostStyle()).toEqual(expect.objectContaining({ width: '100%', height: '1rem' }));
    });

    it('should use a 50% border radius for the circle shape', () => {
        fixture.componentRef.setInput('shape', 'circle');
        fixture.detectChanges();
        expect(component.hostStyle()['borderRadius']).toBe('50%');
    });

    it('should let size override both width and height', () => {
        fixture.componentRef.setInput('size', '3rem');
        fixture.detectChanges();
        expect(component.hostStyle()['width']).toBe('3rem');
        expect(component.hostStyle()['height']).toBe('3rem');
    });

    it('should let an explicit borderRadius override the shape default', () => {
        fixture.componentRef.setInput('shape', 'circle');
        fixture.componentRef.setInput('borderRadius', '4px');
        fixture.detectChanges();
        expect(component.hostStyle()['borderRadius']).toBe('4px');
    });

    it('should add the wave animation class by default and omit it when animation is none', () => {
        fixture.detectChanges();
        expect(component.hostClass()).toContain('skeleton-animate-wave');

        fixture.componentRef.setInput('animation', 'none');
        fixture.detectChanges();
        expect(component.hostClass()).not.toContain('skeleton-animate-wave');
    });

    it('should mark the host aria-hidden', () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.getAttribute('aria-hidden')).toBe('true');
    });
});

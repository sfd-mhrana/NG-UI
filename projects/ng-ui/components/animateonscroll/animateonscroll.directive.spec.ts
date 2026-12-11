import { Component, PLATFORM_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AnimateOnScrollDirective } from './animateonscroll.directive';

type ObserverCallback = (entries: Partial<IntersectionObserverEntry>[]) => void;

class FakeIntersectionObserver {
    static instances: FakeIntersectionObserver[] = [];
    observedEl: Element | null = null;
    disconnected = false;
    unobserved = false;

    constructor(public callback: ObserverCallback, public options?: IntersectionObserverInit) {
        FakeIntersectionObserver.instances.push(this);
    }
    observe(el: Element): void {
        this.observedEl = el;
    }
    unobserve(): void {
        this.unobserved = true;
    }
    disconnect(): void {
        this.disconnected = true;
    }
}

@Component({
    imports: [AnimateOnScrollDirective],
    template: `<div fAnimateOnScroll [enterClass]="enterClass()" [leaveClass]="leaveClass()" [once]="once()" [disabled]="disabled()"
      [threshold]="threshold()" rootMargin="10px"></div>`,
})
class TestHostComponent {
    enterClass = signal('fade-in show');
    leaveClass = signal('fade-out');
    once = signal(true);
    disabled = signal(false);
    threshold = signal(0.5);
}

@Component({
    imports: [AnimateOnScrollDirective],
    template: `<div fAnimateOnScroll></div>`,
})
class DefaultsHostComponent {}

describe('AnimateOnScrollDirective', () => {
    let fixture: ComponentFixture<TestHostComponent>;
    let originalIO: typeof IntersectionObserver;

    beforeEach(() => {
        originalIO = window.IntersectionObserver;
        FakeIntersectionObserver.instances = [];
        (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = FakeIntersectionObserver;
    });

    afterEach(() => {
        window.IntersectionObserver = originalIO;
    });

    function create(platform = 'browser'): void {
        TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [{ provide: PLATFORM_ID, useValue: platform }],
        });
        fixture = TestBed.createComponent(TestHostComponent);
    }

    function div(): HTMLElement {
        return fixture.nativeElement.querySelector('div');
    }

    function observer(): FakeIntersectionObserver {
        return FakeIntersectionObserver.instances[FakeIntersectionObserver.instances.length - 1];
    }

    function fire(isIntersecting: boolean): void {
        observer().callback([{ isIntersecting } as IntersectionObserverEntry]);
    }

    describe('in the browser', () => {
        beforeEach(() => create());

        it('should observe the host element once enabled', () => {
            fixture.detectChanges();
            expect(observer().observedEl).toBe(div());
            expect(FakeIntersectionObserver.instances.length).toBe(1);
        });

        it('should pass threshold and rootMargin to the observer', () => {
            fixture.detectChanges();
            expect(observer().options).toEqual({ threshold: 0.5, rootMargin: '10px' });
        });

        it('should not add any classes before the element intersects', () => {
            fixture.detectChanges();
            expect(div().classList.contains('fade-in')).toBe(false);
        });

        it('should add the enter classes and unobserve on intersect when once=true', () => {
            fixture.detectChanges();
            fire(true);
            expect(div().classList.contains('fade-in')).toBe(true);
            expect(div().classList.contains('show')).toBe(true);
            expect(observer().unobserved).toBe(true);
        });

        it('should remove leave classes on enter', () => {
            fixture.detectChanges();
            div().classList.add('fade-out');
            fire(true);
            expect(div().classList.contains('fade-out')).toBe(false);
        });

        it('should ignore non-intersecting entries when once=true', () => {
            fixture.detectChanges();
            fire(false);
            expect(div().classList.contains('fade-out')).toBe(false);
            expect(observer().unobserved).toBe(false);
        });

        it('should toggle enter/leave classes on repeated intersection when once=false', () => {
            fixture.componentInstance.once.set(false);
            fixture.detectChanges();
            fire(true);
            expect(div().classList.contains('fade-in')).toBe(true);
            fire(false);
            expect(div().classList.contains('fade-in')).toBe(false);
            expect(div().classList.contains('fade-out')).toBe(true);
            fire(true);
            expect(div().classList.contains('fade-in')).toBe(true);
            expect(div().classList.contains('fade-out')).toBe(false);
            expect(observer().unobserved).toBe(false);
        });

        it('should tolerate an empty leaveClass when once=false', () => {
            fixture.componentInstance.once.set(false);
            fixture.componentInstance.leaveClass.set('');
            fixture.detectChanges();
            fire(true);
            expect(() => fire(false)).not.toThrow();
            expect(div().className).toBe('');
        });

        it('should tolerate an empty or whitespace-padded enterClass', () => {
            fixture.componentInstance.enterClass.set('  a   b ');
            fixture.detectChanges();
            fire(true);
            expect(Array.from(div().classList)).toEqual(['a', 'b']);
        });

        it('should not throw when enterClass is empty', () => {
            fixture.componentInstance.enterClass.set('');
            fixture.detectChanges();
            expect(() => fire(true)).not.toThrow();
        });

        it('should process every entry in a batch', () => {
            fixture.componentInstance.once.set(false);
            fixture.detectChanges();
            observer().callback([{ isIntersecting: true }, { isIntersecting: false }] as IntersectionObserverEntry[]);
            expect(div().classList.contains('fade-in')).toBe(false);
            expect(div().classList.contains('fade-out')).toBe(true);
        });

        it('should read the latest enterClass at intersection time', () => {
            fixture.detectChanges();
            fixture.componentInstance.enterClass.set('late');
            fixture.detectChanges();
            fire(true);
            expect(div().classList.contains('late')).toBe(true);
        });

        it('should disconnect when disabled at runtime and re-observe when re-enabled', () => {
            fixture.detectChanges();
            const first = observer();
            fixture.componentInstance.disabled.set(true);
            fixture.detectChanges();
            expect(first.disconnected).toBe(true);
            fixture.componentInstance.disabled.set(false);
            fixture.detectChanges();
            expect(FakeIntersectionObserver.instances.length).toBe(2);
            expect(observer()).not.toBe(first);
            expect(observer().observedEl).toBe(div());
        });

        it('should not create a second observer on unrelated input changes', () => {
            fixture.detectChanges();
            fixture.componentInstance.threshold.set(0.9);
            fixture.detectChanges();
            expect(FakeIntersectionObserver.instances.length).toBe(1);
        });

        it('should disconnect the observer when the host is destroyed', () => {
            fixture.detectChanges();
            const obs = observer();
            fixture.destroy();
            expect(obs.disconnected).toBe(true);
        });

        it('should not create an observer when disabled from the start', () => {
            fixture.componentInstance.disabled.set(true);
            fixture.detectChanges();
            expect(FakeIntersectionObserver.instances.length).toBe(0);
        });

        it('should not throw on destroy when disabled from the start', () => {
            fixture.componentInstance.disabled.set(true);
            fixture.detectChanges();
            expect(() => fixture.destroy()).not.toThrow();
        });
    });

    it('should not observe on the server', () => {
        create('server');
        fixture.detectChanges();
        expect(FakeIntersectionObserver.instances.length).toBe(0);
        expect(() => fixture.destroy()).not.toThrow();
    });

    it('should default to animate-fade-in, once, 0.15 threshold and 0px rootMargin', () => {
        TestBed.configureTestingModule({ imports: [DefaultsHostComponent] });
        const f = TestBed.createComponent(DefaultsHostComponent);
        f.detectChanges();
        expect(observer().options).toEqual({ threshold: 0.15, rootMargin: '0px' });
        fire(true);
        const el = f.nativeElement.querySelector('div') as HTMLElement;
        expect(el.classList.contains('animate-fade-in')).toBe(true);
        expect(observer().unobserved).toBe(true);
    });
});

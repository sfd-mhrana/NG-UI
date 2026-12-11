import { TestBed } from '@angular/core/testing';
import { NgUIConfig, NgUIOptions } from './ng-ui-config.service';

describe('NgUIConfig', () => {
  let config: NgUIConfig;

  beforeEach(() => {
    config = new NgUIConfig();
  });

  it('should provide English translation defaults', () => {
    const t = config.translation();
    expect(t.accept).toBe('Yes');
    expect(t.reject).toBe('No');
    expect(t.choose).toBe('Choose');
    expect(t.upload).toBe('Upload');
    expect(t.cancel).toBe('Cancel');
    expect(t.close).toBe('Close');
    expect(t.clear).toBe('Clear');
    expect(t.apply).toBe('Apply');
    expect(t.remove).toBe('Remove');
    expect(t.weekHeader).toBe('Wk');
    expect(t.firstDayOfWeek).toBe(0);
    expect(t.showMonthAfterYear).toBe(false);
    expect(t.dateFormat).toBe('mm/dd/yy');
    expect(t.dayNames?.length).toBe(7);
    expect(t.dayNamesShort?.length).toBe(7);
    expect(t.dayNamesMin?.length).toBe(7);
    expect(t.monthNames?.length).toBe(12);
    expect(t.monthNamesShort?.length).toBe(12);
    expect(t.dayNames?.[0]).toBe('Sunday');
    expect(t.monthNamesShort?.[11]).toBe('Dec');
  });

  it('should merge partial translation overrides via configure()', () => {
    config.configure({ translation: { accept: 'Confirm', reject: 'Dismiss' } });
    expect(config.translation().accept).toBe('Confirm');
    expect(config.translation().reject).toBe('Dismiss');
    expect(config.translation().today).toBe('Today');
  });

  it('should do nothing when configure() is called without a translation', () => {
    const before = config.translation();
    config.configure({});
    expect(config.translation()).toBe(before);
  });

  it('should tolerate a null/undefined options argument', () => {
    const before = config.translation();
    expect(() => config.configure(undefined as unknown as NgUIOptions)).not.toThrow();
    expect(() => config.configure(null as unknown as NgUIOptions)).not.toThrow();
    expect(config.translation()).toBe(before);
  });

  it('should ignore theme-only options', () => {
    const before = config.translation();
    config.configure({ theme: { options: { darkModeSelector: '.dark', cssLayer: false } } });
    expect(config.translation()).toBe(before);
  });

  it('should accumulate successive configure() calls with the latest value winning', () => {
    config.configure({ translation: { accept: 'A1', cancel: 'C1' } });
    config.configure({ translation: { accept: 'A2' } });
    expect(config.translation().accept).toBe('A2');
    expect(config.translation().cancel).toBe('C1');
  });

  it('should replace array values wholesale rather than merging element-wise', () => {
    config.configure({ translation: { dayNamesMin: ['D', 'L'] } });
    expect(config.translation().dayNamesMin).toEqual(['D', 'L']);
  });

  it('should keep falsy overrides like 0, false and empty string', () => {
    config.configure({ translation: { firstDayOfWeek: 1 } });
    config.configure({ translation: { firstDayOfWeek: 0, showMonthAfterYear: false, accept: '' } });
    expect(config.translation().firstDayOfWeek).toBe(0);
    expect(config.translation().showMonthAfterYear).toBe(false);
    expect(config.translation().accept).toBe('');
  });

  it('should allow arbitrary extra keys and aria maps', () => {
    config.configure({ translation: { aria: { close: 'Close dialog' }, custom: 'x' } });
    expect(config.translation().aria).toEqual({ close: 'Close dialog' });
    expect(config.translation()['custom']).toBe('x');
  });

  it('should produce a new translation object reference on update', () => {
    const before = config.translation();
    config.configure({ translation: { accept: 'Z' } });
    expect(config.translation()).not.toBe(before);
    expect(before.accept).toBe('Yes');
  });

  it('should not be auto-provided in root', () => {
    TestBed.configureTestingModule({});
    expect(() => TestBed.inject(NgUIConfig)).toThrow();
  });

  it('should be injectable when explicitly provided', () => {
    TestBed.configureTestingModule({ providers: [NgUIConfig] });
    expect(TestBed.inject(NgUIConfig).translation().accept).toBe('Yes');
  });
});

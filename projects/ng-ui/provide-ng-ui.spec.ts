import { APP_INITIALIZER, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNgUI, buildBootstrapPreset, ProvideNgUIOptions } from './provide-ng-ui';
import { NgUIConfig } from './services/ng-ui-config.service';
import { getAppliedTheme } from './themes/applier';
import { PRIMARY_PALETTES, SURFACE_PALETTES } from './themes/palettes';

const html = () => document.documentElement;
const flushMutations = () => new Promise<void>((resolve) => setTimeout(resolve));

function runInitializers(options?: ProvideNgUIOptions, platform = 'browser'): void {
  TestBed.configureTestingModule({
    providers: [provideNgUI(options), { provide: PLATFORM_ID, useValue: platform }],
  });
  const initializers = TestBed.inject(APP_INITIALIZER) as unknown as Array<() => void>;
  TestBed.runInInjectionContext(() => initializers.forEach((init) => init()));
}

describe('provideNgUI', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    html().removeAttribute('style');
    html().removeAttribute('class');
    html().removeAttribute('data-f-preset');
  });

  it('should register an NgUIConfig configured with the given translation overrides', () => {
    TestBed.configureTestingModule({
      providers: [provideNgUI({ translation: { accept: 'Confirm' } })],
    });
    const config = TestBed.inject(NgUIConfig);
    expect(config.translation().accept).toBe('Confirm');
    expect(config.translation().reject).toBe('No');
  });

  it('should register an NgUIConfig with defaults when no options are passed', () => {
    TestBed.configureTestingModule({ providers: [provideNgUI()] });
    expect(TestBed.inject(NgUIConfig).translation().accept).toBe('Yes');
  });

  it('should register an APP_INITIALIZER that applies theme CSS variables to the document root', () => {
    runInitializers({ theme: { preset: { preset: 'Aura', primary: 'emerald' } } });
    expect(html().style.getPropertyValue('--f-primary-500')).toBe('#10b981');
  });

  it('should default to the Aura/violet theme when no options are provided', () => {
    runInitializers();
    expect(html().style.getPropertyValue('--f-content-border-radius')).toBe('6px');
    expect(html().style.getPropertyValue('--f-primary-500')).toBe(PRIMARY_PALETTES['violet']['500']);
    expect(html().dataset['fPreset']).toBe('Aura');
  });

  it('should unwrap the { preset, options } form of the theme preset', () => {
    runInitializers({ theme: { preset: { preset: { preset: 'Lara', primary: 'rose' }, options: { darkModeSelector: '.app-dark' } } } });
    expect(html().dataset['fPreset']).toBe('Lara');
    expect(html().style.getPropertyValue('--f-primary-500')).toBe(PRIMARY_PALETTES['rose']['500']);
  });

  it('should not touch the document on a non-browser platform', () => {
    runInitializers({ theme: { preset: { preset: 'Nora' } } }, 'server');
    expect(html().getAttribute('style')).toBeNull();
    expect(html().dataset['fPreset']).toBeUndefined();
  });

  it('should start in dark mode when the root already carries the default dark class', () => {
    html().classList.add('app-dark');
    runInitializers();
    expect(getAppliedTheme().darkTheme).toBe(true);
    expect(html().style.getPropertyValue('--f-surface-500')).toBe(SURFACE_PALETTES['zinc']['500']);
  });

  it('should start in dark mode when the root carries a custom dark class', () => {
    html().classList.add('my-dark');
    runInitializers({ theme: { options: { darkModeSelector: '.my-dark' } } });
    expect(getAppliedTheme().darkTheme).toBe(true);
  });

  it('should start in light mode when no dark class is present', () => {
    runInitializers();
    expect(getAppliedTheme().darkTheme).toBe(false);
    expect(html().style.getPropertyValue('--f-content-background')).toBe('var(--f-surface-0)');
  });

  it('should re-apply dark semantics when the dark class is toggled on and off', async () => {
    runInitializers();
    html().classList.add('app-dark');
    await flushMutations();
    expect(getAppliedTheme().darkTheme).toBe(true);
    expect(html().style.getPropertyValue('--f-content-background')).toBe('var(--f-surface-900)');
    html().classList.remove('app-dark');
    await flushMutations();
    expect(getAppliedTheme().darkTheme).toBe(false);
    expect(html().style.getPropertyValue('--f-content-background')).toBe('var(--f-surface-0)');
  });

  it('should follow a custom dark-mode selector when the class flips', async () => {
    runInitializers({ theme: { options: { darkModeSelector: '.my-dark' } } });
    html().classList.add('my-dark');
    await flushMutations();
    expect(getAppliedTheme().darkTheme).toBe(true);
  });

  it('should ignore unrelated class changes on the root', async () => {
    runInitializers({ theme: { preset: { preset: 'Nora', primary: 'noir' } } });
    html().style.setProperty('--f-content-background', 'sentinel');
    html().classList.add('some-other-class');
    await flushMutations();
    expect(html().style.getPropertyValue('--f-content-background')).toBe('sentinel');
  });

  it('should rebuild the currently applied theme, not the bootstrap one, on a flip', async () => {
    runInitializers({ theme: { preset: { preset: 'Aura', primary: 'emerald' } } });
    const { applyTheme } = await import('./themes/applier');
    applyTheme({ preset: 'Lara', primary: 'rose' });
    html().classList.add('app-dark');
    await flushMutations();
    expect(getAppliedTheme()).toEqual(expect.objectContaining({ preset: 'Lara', primary: 'rose', darkTheme: true }));
    expect(html().dataset['fPreset']).toBe('Lara');
  });

  it('should stop observing the root once the environment injector is destroyed', async () => {
    runInitializers();
    TestBed.resetTestingModule();
    html().style.setProperty('--f-content-background', 'sentinel');
    html().classList.add('app-dark');
    await flushMutations();
    expect(html().style.getPropertyValue('--f-content-background')).toBe('sentinel');
  });
});

describe('buildBootstrapPreset', () => {
  it('should return preset/primary/surface defaults when nothing is stored and isMemorable is false', () => {
    expect(buildBootstrapPreset({ isMemorable: false })).toEqual({
      preset: 'Aura',
      primary: 'violet',
      surface: null,
    });
  });

  it('should use provided envConfig values over hardcoded defaults', () => {
    expect(buildBootstrapPreset({ preset: 'Lara', primary: 'emerald', surface: 'zinc', isMemorable: false })).toEqual({
      preset: 'Lara',
      primary: 'emerald',
      surface: 'zinc',
    });
  });
});

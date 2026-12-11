import { DestroyRef, EnvironmentProviders, inject, makeEnvironmentProviders, PLATFORM_ID, provideAppInitializer } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NgUIConfig, NgUIOptions } from './services/ng-ui-config.service';
import { applyTheme, buildBootstrapPreset, getAppliedTheme, ApplyThemeOptions, BootstrapPresetConfig } from './themes/applier';
import { PresetName } from './themes/presets';

export interface ProvideNgUIOptions {
  theme?: {
    preset?: ApplyThemeOptions | { preset: ApplyThemeOptions; options: { darkModeSelector?: string } };
    options?: { darkModeSelector?: string };
  };
  translation?: NgUIOptions['translation'];
  ripple?: boolean;
}

function initializeNgUITheme(options: ProvideNgUIOptions, platformId: object): MutationObserver | null {
  if (!isPlatformBrowser(platformId)) return null;

  let themeOptions: ApplyThemeOptions = {};

  const themePreset = options?.theme?.preset;
  if (themePreset && typeof themePreset === 'object' && 'preset' in themePreset && 'options' in themePreset) {
    themeOptions = (themePreset as { preset: ApplyThemeOptions }).preset;
  } else if (themePreset) {
    themeOptions = themePreset as ApplyThemeOptions;
  }

  const darkModeSelector = options?.theme?.options?.darkModeSelector ?? '.app-dark';
  const isDarkNow = (): boolean =>
    document.documentElement.classList.contains(darkModeSelector.replace('.', '')) ||
    document.documentElement.getAttribute('class')?.includes('app-dark') === true;
  const isDark = isDarkNow();

  applyTheme({ ...themeOptions, darkTheme: isDark });

  // Re-apply the semantics when dark mode flips. Two things matter here:
  //
  //  * Only a real light/dark flip may trigger a re-apply. The root element carries
  //    other theme classes too — `f-primary-noir`, published whenever the primary
  //    ramp is a neutral — and reacting to those turned picking the Nora preset
  //    (whose signature primary is noir) into a self-inflicted theme reset.
  //  * The re-apply rebuilds the theme the user is currently on, not the one the app
  //    booted with. `themeOptions` is the bootstrap snapshot and goes stale the
  //    moment anyone touches the configurator.
  let wasDark = isDark;
  const observer = new MutationObserver(() => {
    const nowDark = isDarkNow();
    if (nowDark === wasDark) return;
    wasDark = nowDark;
    applyTheme({ ...getAppliedTheme(), darkTheme: nowDark });
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return observer;
}

export function provideNgUI(options?: ProvideNgUIOptions): EnvironmentProviders {
  const configOptions: NgUIOptions = {
    theme: {
      options: {
        darkModeSelector: options?.theme?.options?.darkModeSelector ?? '.app-dark',
      },
    },
    translation: options?.translation,
  };

  return makeEnvironmentProviders([
    {
      provide: NgUIConfig,
      useFactory: () => {
        const config = new NgUIConfig();
        config.configure(configOptions);
        return config;
      },
    },
    provideAppInitializer(() => {
      const observer = initializeNgUITheme(options ?? {}, inject(PLATFORM_ID));
      if (observer) inject(DestroyRef).onDestroy(() => observer.disconnect());
    }),
  ]);
}

export { buildBootstrapPreset };
export type { PresetName, ApplyThemeOptions, BootstrapPresetConfig };

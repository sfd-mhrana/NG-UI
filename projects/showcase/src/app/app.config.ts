import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { ConfirmationService, MessageService, buildBootstrapPreset, provideNgUI } from '@flusys/ng-ui';
import { routes } from './app.routes';
import { provideTranslation } from './i18n/translate';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideNgUI({
      theme: {
        preset: buildBootstrapPreset({ preset: 'Aura', primary: 'emerald' }),
        options: { darkModeSelector: '.app-dark' },
      },
    }),
    MessageService,
    ConfirmationService,
    provideTranslation('en'),
  ],
};

import { HttpClient } from '@angular/common/http';
import {
  EnvironmentProviders,
  Injectable,
  Pipe,
  PipeTransform,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

type Messages = Record<string, string>;

@Injectable({ providedIn: 'root' })
export class TranslateService {
  private readonly http = inject(HttpClient);
  private readonly _messages = signal<Messages>({});
  private readonly _language = signal('en');

  readonly language = this._language.asReadonly();

  async use(language: string): Promise<void> {
    const messages = await firstValueFrom(this.http.get<Messages>(`i18n/${language}.json`));
    this._messages.set(messages);
    this._language.set(language);
  }

  translate(key: string): string {
    return this._messages()[key] ?? key;
  }
}

@Pipe({ name: 'translate', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly translateService = inject(TranslateService);

  transform(key: string): string {
    return this.translateService.translate(key);
  }
}

export function provideTranslation(defaultLanguage = 'en'): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAppInitializer(() => inject(TranslateService).use(defaultLanguage)),
  ]);
}

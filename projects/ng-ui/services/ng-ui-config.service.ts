import { signal, Service } from '@angular/core';

export interface NgUITranslationConfig {
  accept?: string;
  reject?: string;
  choose?: string;
  upload?: string;
  cancel?: string;
  close?: string;
  clear?: string;
  apply?: string;
  remove?: string;
  today?: string;
  weekHeader?: string;
  firstDayOfWeek?: number;
  showMonthAfterYear?: boolean;
  dateFormat?: string;
  dayNames?: string[];
  dayNamesShort?: string[];
  dayNamesMin?: string[];
  monthNames?: string[];
  monthNamesShort?: string[];
  aria?: Record<string, string>;
  [key: string]: unknown;
}

export interface NgUIOptions {
  theme?: {
    options?: {
      darkModeSelector?: string;
      cssLayer?: { name: string; order: string } | false;
    };
  };
  translation?: NgUITranslationConfig;
}

@Service({ autoProvided: false })
export class NgUIConfig {
  private readonly _translation = signal<NgUITranslationConfig>({
    accept: 'Yes',
    reject: 'No',
    choose: 'Choose',
    upload: 'Upload',
    cancel: 'Cancel',
    close: 'Close',
    clear: 'Clear',
    apply: 'Apply',
    remove: 'Remove',
    today: 'Today',
    weekHeader: 'Wk',
    firstDayOfWeek: 0,
    showMonthAfterYear: false,
    dateFormat: 'mm/dd/yy',
    dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    dayNamesShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    dayNamesMin: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    monthNamesShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  });

  readonly translation = this._translation.asReadonly();

  configure(options: NgUIOptions): void {
    if (options?.translation) {
      this._translation.update(t => ({ ...t, ...options.translation }));
    }
  }
}

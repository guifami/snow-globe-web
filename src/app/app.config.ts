import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { BrowserCourier } from './infrastructure/browser-courier';
import { BrowserMotion } from './infrastructure/browser-motion';
import { BrowserOrchestra } from './infrastructure/browser-orchestra';
import { CanvasTypesetter } from './infrastructure/canvas-typesetter';
import { Courier } from './ports/courier';
import { Motion } from './ports/motion';
import { Orchestra } from './ports/orchestra';
import { Typesetter } from './ports/typesetter';
import { Desk } from './state/desk';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    { provide: Orchestra, useClass: BrowserOrchestra },
    { provide: Motion, useClass: BrowserMotion },
    { provide: Courier, useClass: BrowserCourier },
    { provide: Typesetter, useClass: CanvasTypesetter },
    Desk,
  ],
};

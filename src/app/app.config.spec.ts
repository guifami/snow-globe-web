import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { BrowserCourier } from './infrastructure/browser-courier';
import { BrowserMotion } from './infrastructure/browser-motion';
import { BrowserOrchestra } from './infrastructure/browser-orchestra';
import { CanvasTypesetter } from './infrastructure/canvas-typesetter';
import { Courier } from './ports/courier';
import { Motion } from './ports/motion';
import { Orchestra } from './ports/orchestra';
import { Typesetter } from './ports/typesetter';

describe('appConfig', () => {
  it('gives each port to its browser adapter', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    expect(TestBed.inject(Orchestra)).toBeInstanceOf(BrowserOrchestra);
    expect(TestBed.inject(Motion)).toBeInstanceOf(BrowserMotion);
    expect(TestBed.inject(Courier)).toBeInstanceOf(BrowserCourier);
    expect(TestBed.inject(Typesetter)).toBeInstanceOf(CanvasTypesetter);
  });
});

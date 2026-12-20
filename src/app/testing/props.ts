// Stand-ins for everything that needs a real browser.
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Gift, wrap } from '../domain/gift';
import { Courier, Delivery } from '../ports/courier';
import { Motion } from '../ports/motion';
import { Orchestra } from '../ports/orchestra';
import { Scene, Theater } from '../ports/theater';
import { Typesetter } from '../ports/typesetter';
import { Desk } from '../state/desk';

export const fakeScene = () => ({
  draw: vi.fn(),
  engrave: vi.fn(),
  freeze: vi.fn(),
  glass: vi.fn(() => ({ x: 200, y: 200, radius: 100 })),
  photograph: vi.fn(async () => new Blob(['jpg'])),
  dispose: vi.fn(),
});

export const props = {
  scene: fakeScene(),
  theater: { open: vi.fn<Theater['open']>() },
  orchestra: {
    play: vi.fn(),
    stop: vi.fn(),
    pulse: vi.fn(() => null as number | null),
    swirl: vi.fn(),
  },
  motion: { listen: vi.fn<Motion['listen']>(async () => undefined) },
  courier: {
    shares: true,
    share: vi.fn<Courier['share']>(async () => 'shared' as Delivery),
    copy: vi.fn<Courier['copy']>(async () => 'copied' as Delivery),
    keep: vi.fn(),
  },
  typesetter: {
    set: vi.fn<Typesetter['set']>(async () => ({
      width: 20,
      height: 10,
      ink: new Uint8ClampedArray(200).fill(255),
    })),
  },
};

/** Sets the table again. A gift in the link starts the page as who received it sees it. */
export function setTable(gift: Gift | null = null, calm = false): void {
  vi.clearAllMocks();
  props.scene = fakeScene();
  props.theater.open.mockImplementation(async (_, progress) => {
    progress(0.5);
    return props.scene as Scene;
  });
  props.orchestra.pulse.mockReturnValue(null);
  props.courier.shares = true;
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduced-motion') && calm,
  })) as typeof window.matchMedia;
  history.replaceState(null, '', gift ? `/#${wrap(gift)}` : '/');
  TestBed.configureTestingModule({
    providers: [
      provideZonelessChangeDetection(),
      { provide: Theater, useValue: props.theater },
      { provide: Orchestra, useValue: props.orchestra },
      { provide: Motion, useValue: props.motion },
      { provide: Courier, useValue: props.courier },
      { provide: Typesetter, useValue: props.typesetter },
      Desk,
    ],
  });
}

export const GIFT: Gift = { to: 'Ana', from: 'Bento', message: 'Feliz Natal!', level: 4, tune: 1 };

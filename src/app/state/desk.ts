import { computed, DestroyRef, DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { LEVELS } from '../domain/exaggeration';
import { Frost } from '../domain/frost';
import { EMPTY, Gift, NOBODY, unwrap, wrap } from '../domain/gift';
import { inLines, pointsOn } from '../domain/lettering';
import { TUNES } from '../domain/tunes';
import { Courier, Delivery } from '../ports/courier';
import { Motion } from '../ports/motion';
import { Orchestra } from '../ports/orchestra';
import { Moment, Scene } from '../ports/theater';
import { Typesetter } from '../ports/typesetter';
import { Show } from './show';

/** `arrival`: the globe came frozen. `opened`: reading what came with it. `workshop`: making one. */
export type Step = 'arrival' | 'opened' | 'workshop';

/** Phones have less memory and smaller flakes. */
const SMALL_SCREEN = '(max-width: 900px), (max-height: 500px)';
const SLOW_HAND = 450;

/** The table where the gift is made, and where it is opened. */
@Injectable()
export class Desk {
  private readonly orchestra = inject(Orchestra);
  private readonly motion = inject(Motion);
  private readonly courier = inject(Courier);
  private readonly typesetter = inject(Typesetter);
  private readonly window = inject(DOCUMENT).defaultView!;

  private readonly received = unwrap(this.window.location.hash);
  readonly gift = signal<Gift>(this.received ?? EMPTY);
  readonly step = signal<Step>(this.received ? 'arrival' : 'workshop');
  readonly playing = signal(false);
  readonly frost = this.received ? new Frost() : null;
  readonly show = new Show({
    calm: this.window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    flakes: this.window.matchMedia(SMALL_SCREEN).matches ? 3000 : 5600,
  });
  readonly scene = signal<Scene | null>(null);

  readonly levels = LEVELS;
  readonly level = computed(() => LEVELS[this.gift().level]);
  readonly tune = computed(() => TUNES[this.gift().tune]);
  readonly plate = computed(() => this.gift().to.trim() || NOBODY);
  readonly link = computed(() => {
    const { origin, pathname } = this.window.location;
    return `${origin}${pathname}#${wrap(this.gift())}`;
  });

  private moment: Moment | null = null;

  constructor() {
    effect(() => this.show.setLevel(this.gift().level));
    effect(() => this.scene()?.engrave(this.plate(), `Natal de ${new Date().getFullYear()}`));
    effect((onCleanup) => {
      const name = this.plate();
      const waiting = setTimeout(() => void this.spell(name), SLOW_HAND);
      onCleanup(() => clearTimeout(waiting));
    });
    effect(() => {
      if (this.playing()) this.orchestra.play(this.tune(), this.gift().level);
      else this.orchestra.stop();
    });
    inject(DestroyRef).onDestroy(() => this.orchestra.stop());
    if (this.step() === 'workshop') this.show.wake();
  }

  change(part: Partial<Gift>): void {
    this.gift.update((gift) => ({ ...gift, ...part }));
  }

  advance(seconds: number): Moment {
    return (this.moment = this.show.advance(seconds, this.orchestra.pulse()));
  }

  shake(force = 0.85, side = 1): void {
    this.show.shake(force, side);
    if (this.playing()) this.orchestra.swirl(force);
    void this.motion.listen((strength, way) => this.shake(strength, way));
  }

  /** Winds the music box, or stops it. */
  wind(): void {
    this.playing.update((playing) => !playing);
  }

  nextTune(): void {
    this.change({ tune: (this.gift().tune + 1) % TUNES.length });
  }

  /** The glass is clean enough: lights, music and snow. */
  open(): void {
    if (this.step() !== 'arrival') return;
    this.step.set('opened');
    this.frost!.melt();
    this.playing.set(true);
    this.show.wake();
    this.shake(0.8);
  }

  /** Who received one wants to make another. */
  startOver(): void {
    const { pathname, search } = this.window.location;
    this.window.history.replaceState(null, '', pathname + search);
    const { level, tune } = this.gift();
    this.gift.set({ ...EMPTY, level, tune });
    this.step.set('workshop');
  }

  get shares(): boolean {
    return this.courier.shares;
  }

  share(): Promise<Delivery> {
    const { to } = this.gift();
    const text = to.trim()
      ? `${to.trim()}, tem um Natal dentro deste link:`
      : 'Tem um Natal dentro deste link:';
    return this.courier.share(text, this.link());
  }

  copy(): Promise<Delivery> {
    return this.courier.copy(this.link());
  }

  async photograph(): Promise<void> {
    const scene = this.scene();
    if (!scene || !this.moment) return;
    this.courier.keep(await scene.photograph(this.moment), 'natal-exagerado.jpg');
  }

  private async spell(name: string): Promise<void> {
    const ink = await this.typesetter.set(inLines(name));
    if (name !== this.plate()) return;
    this.show.spell(pointsOn(ink, 2600));
    // The first name shows what the snow can do. After that, it answers to who types.
    if (this.step() !== 'arrival') this.show.shake(0.55);
  }
}

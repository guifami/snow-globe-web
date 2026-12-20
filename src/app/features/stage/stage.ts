import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Scene, Theater } from '../../ports/theater';
import { Desk } from '../../state/desk';

interface Touch {
  x: number;
  y: number;
  time: number;
}

/** The globe on the table, and the hand that holds it. */
@Component({
  selector: 'app-stage',
  template: `
    <!-- A photo of the same table, so that nobody waits in the dark. -->
    <picture [class.sharp]="broken()">
      <source media="(orientation: portrait)" srcset="stills/tall.jpg" />
      <img src="stills/wide.jpg" alt="" />
    </picture>
    <canvas
      #canvas
      tabindex="0"
      role="img"
      [attr.aria-label]="
        'Globo de neve com uma vila de Natal. Na placa está escrito: ' + desk.plate()
      "
      [class.ready]="desk.scene()"
      [class.frozen]="desk.step() === 'arrival'"
      (pointerdown)="grab($event)"
      (pointermove)="drag($event)"
      (pointerup)="release()"
      (pointercancel)="release()"
      (keydown)="press($event)"
    ></canvas>
    @if (broken()) {
      <p role="status">
        Este navegador não consegue desenhar o globo em 3D, então aqui fica uma foto dele. O link
        funciona do mesmo jeito.
      </p>
    } @else if (!desk.scene()) {
      <p role="status">Acendendo as luzes: {{ done() }}%</p>
    }
  `,
  styleUrl: './stage.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stage implements AfterViewInit {
  protected readonly desk = inject(Desk);
  protected readonly done = signal(0);
  protected readonly broken = signal(false);
  private readonly theater = inject(Theater);
  private readonly destroyed = inject(DestroyRef);
  private readonly window = inject(DOCUMENT).defaultView!;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private touch: Touch | null = null;
  private before = 0;
  private asked = 0;

  async ngAfterViewInit(): Promise<void> {
    const { desk, window } = this;
    let scene: Scene;
    try {
      scene = await this.theater.open(this.canvas().nativeElement, (done) =>
        this.done.set(Math.round(done * 100)),
      );
    } catch {
      this.broken.set(true);
      return;
    }
    scene.freeze(desk.frost);
    desk.scene.set(scene);
    const frame = (now: number) => {
      const seconds = this.before ? (now - this.before) / 1000 : 0;
      this.before = now;
      if (desk.frost?.step(seconds)) scene.freeze(desk.frost.gone ? null : desk.frost);
      scene.draw(desk.advance(seconds));
      this.asked = window.requestAnimationFrame(frame);
    };
    this.asked = window.requestAnimationFrame(frame);
    this.destroyed.onDestroy(() => {
      window.cancelAnimationFrame(this.asked);
      scene.dispose();
    });
  }

  protected grab(event: PointerEvent): void {
    if (!this.desk.scene()) return;
    this.canvas().nativeElement.setPointerCapture(event.pointerId);
    this.touch = this.at(event);
    this.wipe(this.touch, this.touch);
  }

  protected drag(event: PointerEvent): void {
    const before = this.touch;
    if (!before) return;
    const now = this.at(event);
    this.touch = now;
    if (this.wipe(before, now)) return;
    this.desk.show.turn((now.x - before.x) * 1.1, (now.time - before.time) / 1000);
  }

  protected release(): void {
    if (!this.touch) return;
    this.touch = null;
    this.desk.show.letGo();
    if (this.desk.frost?.enough) this.desk.open();
  }

  protected press(event: KeyboardEvent): void {
    const { desk } = this;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      desk.show.turn(event.key === 'ArrowLeft' ? -0.2 : 0.2, 0.1);
      desk.show.letGo();
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (desk.step() === 'arrival') desk.open();
      else desk.shake();
    }
  }

  /** @returns true when there was ice to take. */
  private wipe(from: Touch, to: Touch): boolean {
    const { frost, scene, step } = this.desk;
    if (!frost || step() !== 'arrival') return false;
    frost.wipe(from.x, from.y, to.x, to.y);
    scene()!.freeze(frost);
    return true;
  }

  /** Where the finger is, with 0,0 in the center of the glass and 1 at its edge. */
  private at({ clientX, clientY, timeStamp }: PointerEvent): Touch {
    const { left, top } = this.canvas().nativeElement.getBoundingClientRect();
    const { x, y, radius } = this.desk.scene()!.glass();
    return {
      x: (clientX - left - x) / radius,
      y: (y - (clientY - top)) / radius,
      time: timeStamp,
    };
  }
}

import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { Level } from '../../domain/exaggeration';

/** A string of lamps. Each one that lights up is one more step of exaggeration. */
@Component({
  selector: 'app-dial',
  templateUrl: './dial.html',
  styleUrl: './dial.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dial {
  readonly levels = input.required<readonly Level[]>();
  readonly value = model.required<number>();

  protected slide(event: Event): void {
    this.value.set((event.target as HTMLInputElement).valueAsNumber);
  }
}

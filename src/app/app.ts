import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Arrival } from './features/arrival/arrival';
import { Stage } from './features/stage/stage';
import { Workshop } from './features/workshop/workshop';
import { Desk } from './state/desk';

export const REPOSITORY = 'https://github.com/guifami/snow-globe-web';

@Component({
  selector: 'app-root',
  imports: [Arrival, Stage, Workshop],
  template: `
    <main>
      <app-stage />
      @if (desk.step() === 'workshop') {
        <app-workshop />
      } @else {
        <app-arrival />
      }
    </main>
    <a [href]="repository" target="_blank" rel="noopener">Como foi feito</a>
  `,
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly desk = inject(Desk);
  protected readonly repository = REPOSITORY;
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NAME_LIMIT } from '../../domain/gift';
import { Desk } from '../../state/desk';
import { Dial } from '../dial/dial';
import { SendCard } from '../send-card/send-card';

/** Where the globe gets a name, a level of exaggeration and a song. */
@Component({
  selector: 'app-workshop',
  imports: [Dial, SendCard],
  templateUrl: './workshop.html',
  styleUrl: './workshop.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Workshop {
  protected readonly desk = inject(Desk);
  protected readonly limit = NAME_LIMIT;

  protected rename(event: Event): void {
    this.desk.change({ to: (event.target as HTMLInputElement).value });
  }
}

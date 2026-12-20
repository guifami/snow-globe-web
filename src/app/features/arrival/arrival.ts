import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Desk } from '../../state/desk';

/** What the person who received the link reads: first the invitation to wipe the glass, then the message. */
@Component({
  selector: 'app-arrival',
  templateUrl: './arrival.html',
  styleUrl: './arrival.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Arrival {
  protected readonly desk = inject(Desk);
}

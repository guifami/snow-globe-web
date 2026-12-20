import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MESSAGE_LIMIT, NAME_LIMIT } from '../../domain/gift';
import { Delivery } from '../../ports/courier';
import { Desk } from '../../state/desk';

const NEWS: Partial<Record<Delivery, string>> = {
  copied: 'Link copiado. Agora é só colar na conversa.',
  failed: 'Não consegui copiar. Selecione o link abaixo e copie você.',
  shared: 'Pronto, foi.',
};

/** The card that goes with the globe. */
@Component({
  selector: 'app-send-card',
  templateUrl: './send-card.html',
  styleUrl: './send-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SendCard {
  protected readonly desk = inject(Desk);
  protected readonly nameLimit = NAME_LIMIT;
  protected readonly messageLimit = MESSAGE_LIMIT;
  protected readonly news = signal('');
  protected readonly stuck = signal(false);
  protected readonly left = computed(() => MESSAGE_LIMIT - this.desk.gift().message.length);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.news.set('');
    this.stuck.set(false);
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected write(part: 'from' | 'message', event: Event): void {
    this.desk.change({ [part]: (event.target as HTMLInputElement).value });
    this.news.set('');
  }

  protected async deliver(sending: Promise<Delivery>): Promise<void> {
    const result = await sending;
    this.news.set(NEWS[result] ?? '');
    this.stuck.set(result === 'failed');
  }
}

import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Courier, Delivery } from '../ports/courier';

@Injectable()
export class BrowserCourier extends Courier {
  private readonly document = inject(DOCUMENT);
  private readonly navigator = this.document.defaultView!.navigator;
  override readonly shares = typeof this.navigator.share === 'function';

  async share(text: string, url: string): Promise<Delivery> {
    try {
      await this.navigator.share({ text, url });
      return 'shared';
    } catch (error) {
      return (error as Error).name === 'AbortError' ? 'cancelled' : this.copy(url);
    }
  }

  async copy(url: string): Promise<Delivery> {
    try {
      await this.navigator.clipboard.writeText(url);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  keep(picture: Blob, name: string): void {
    const link = this.document.createElement('a');
    link.href = URL.createObjectURL(picture);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }
}

export type Delivery = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Who takes things out of the page. */
export abstract class Courier {
  /** Does the system have a way to share? */
  abstract readonly shares: boolean;
  abstract share(text: string, url: string): Promise<Delivery>;
  abstract copy(url: string): Promise<Delivery>;
  abstract keep(picture: Blob, name: string): void;
}

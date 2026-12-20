export const ICE_SIZE = 128;
/** With this much clear, there is no more reason to wipe. */
const ENOUGH = 0.42;

/** The ice over the glass of who receives the globe. The finger wipes it. */
export class Frost {
  readonly size = ICE_SIZE;
  /** 255 is frozen and 0 is clear. The first row is the one below. */
  readonly film = new Uint8Array(ICE_SIZE * ICE_SIZE).fill(255);
  private melting = false;

  /** From 0, all frozen, to 1. It only counts what is over the glass. */
  get cleared(): number {
    let clear = 0;
    let all = 0;
    for (let y = 0; y < ICE_SIZE; y++) {
      for (let x = 0; x < ICE_SIZE; x++) {
        if (Math.hypot(x - 63.5, y - 63.5) > 60) continue;
        all += 255;
        clear += 255 - this.film[y * ICE_SIZE + x];
      }
    }
    return clear / all;
  }

  get enough(): boolean {
    return this.cleared >= ENOUGH;
  }

  get gone(): boolean {
    return this.film.every((ice) => ice === 0);
  }

  /** Takes the ice along a line. The center of the glass is 0,0 and its edge is at 1. */
  wipe(fromX: number, fromY: number, toX: number, toY: number, width = 0.17): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(toX - fromX, toY - fromY) / (width / 3)));
    for (let i = 0; i <= steps; i++) {
      this.touch(fromX + ((toX - fromX) * i) / steps, fromY + ((toY - fromY) * i) / steps, width);
    }
  }

  melt(): void {
    this.melting = true;
  }

  /** @returns true when something changed. */
  step(seconds: number): boolean {
    if (!this.melting || this.gone) return false;
    const loss = Math.max(1, Math.round(seconds * 190));
    for (let i = 0; i < this.film.length; i++) this.film[i] = Math.max(0, this.film[i] - loss);
    return true;
  }

  private touch(x: number, y: number, width: number): void {
    const cx = ((x + 1) / 2) * ICE_SIZE;
    const cy = ((y + 1) / 2) * ICE_SIZE;
    const r = (width / 2) * ICE_SIZE;
    for (let row = Math.max(0, Math.floor(cy - r)); row <= Math.min(ICE_SIZE - 1, cy + r); row++) {
      for (
        let col = Math.max(0, Math.floor(cx - r));
        col <= Math.min(ICE_SIZE - 1, cx + r);
        col++
      ) {
        const far = Math.hypot(col + 0.5 - cx, row + 0.5 - cy) / r;
        const left = 255 * Math.min(1, Math.max(0, (far - 0.62) / 0.38));
        const at = row * ICE_SIZE + col;
        this.film[at] = Math.min(this.film[at], left);
      }
    }
  }
}

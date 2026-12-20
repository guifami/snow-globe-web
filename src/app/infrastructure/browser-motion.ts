import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Motion } from '../ports/motion';

/** In m/s². Walking stays under it. */
const A_SHAKE = 13;
const THE_HARDEST = 34;
const REST = 320;

type Permission = { requestPermission?: () => Promise<'granted' | 'denied'> };

@Injectable()
export class BrowserMotion extends Motion {
  private readonly window = inject(DOCUMENT).defaultView!;
  private listening = false;

  async listen(shaken: (force: number, side: number) => void): Promise<void> {
    const sensor = this.window.DeviceMotionEvent as unknown as Permission | undefined;
    if (!sensor || this.listening) return;
    this.listening = true;
    try {
      if ((await sensor.requestPermission?.()) === 'denied') return;
    } catch {
      // Asked too late after the tap. The next one tries again.
      this.listening = false;
      return;
    }
    let last = -REST;
    this.window.addEventListener('devicemotion', ({ acceleration, timeStamp }) => {
      const { x, y, z } = { ...acceleration };
      const force = Math.hypot(x ?? 0, y ?? 0, z ?? 0);
      if (force < A_SHAKE || timeStamp - last < REST) return;
      last = timeStamp;
      shaken(Math.min(1, force / THE_HARDEST), (x ?? 0) < 0 ? -1 : 1);
    });
  }
}

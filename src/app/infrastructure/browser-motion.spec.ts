import { TestBed } from '@angular/core/testing';
import { BrowserMotion } from './browser-motion';

type Reading = { x?: number | null; y?: number | null; z?: number | null } | null;

describe('BrowserMotion', () => {
  let motion: BrowserMotion;
  const shaken = vi.fn();
  const sensor = (value: unknown) => Object.assign(window, { DeviceMotionEvent: value });
  const move = (acceleration: Reading, timeStamp: number) => {
    const event = new Event('devicemotion');
    Object.defineProperties(event, {
      acceleration: { value: acceleration },
      timeStamp: { value: timeStamp },
    });
    window.dispatchEvent(event);
  };

  beforeEach(() => {
    shaken.mockReset();
    TestBed.configureTestingModule({ providers: [BrowserMotion] });
    motion = TestBed.inject(BrowserMotion);
  });

  it('does nothing where there is no sensor', async () => {
    sensor(undefined);
    await motion.listen(shaken);
    move({ x: 50 }, 0);
    expect(shaken).not.toHaveBeenCalled();
  });

  it('feels strong moves, one at a time, and which side they go', async () => {
    sensor(class {});
    await motion.listen(shaken);
    await motion.listen(shaken);
    move(null, 0);
    move({ x: 3, y: 2, z: null }, 10);
    expect(shaken).not.toHaveBeenCalled();
    move({ x: -17, y: 0, z: 0 }, 20);
    move({ x: 30, y: 0, z: 0 }, 100);
    move({ x: null, y: 90, z: 0 }, 900);
    expect(shaken.mock.calls).toEqual([
      [0.5, -1],
      [1, 1],
    ]);
  });

  it('asks first where the phone wants it, and accepts a no', async () => {
    const requestPermission = vi.fn(async () => 'denied');
    sensor({ requestPermission });
    await motion.listen(shaken);
    move({ x: 40 }, 0);
    expect(requestPermission).toHaveBeenCalledOnce();
    expect(shaken).not.toHaveBeenCalled();
  });

  it('tries again when it asked too late', async () => {
    const requestPermission = vi
      .fn()
      .mockRejectedValueOnce(new Error('late'))
      .mockResolvedValue('granted');
    sensor({ requestPermission });
    await motion.listen(shaken);
    await motion.listen(shaken);
    move({ x: 40 }, 0);
    expect(requestPermission).toHaveBeenCalledTimes(2);
    expect(shaken).toHaveBeenCalledOnce();
  });
});

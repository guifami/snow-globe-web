import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Gift } from '../../domain/gift';
import { Desk } from '../../state/desk';
import { GIFT, props, setTable } from '../../testing/props';
import { Stage } from './stage';

describe('Stage', () => {
  let fixture: ComponentFixture<Stage>;
  let desk: Desk;
  let waiting: FrameRequestCallback[] = [];
  /** Angular also asks for frames, so each one answers everybody who was waiting. */
  const frame = (now: number) => waiting.splice(0).forEach((callback) => callback(now));
  const page = () => fixture.nativeElement as HTMLElement;
  const canvas = () => page().querySelector('canvas')!;

  const raise = async (gift: Gift | null = null) => {
    setTable(gift);
    waiting = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      waiting.push(callback);
      return 7;
    });
    HTMLElement.prototype.setPointerCapture = vi.fn();
    fixture = TestBed.createComponent(Stage);
    desk = TestBed.inject(Desk);
    await fixture.whenStable();
  };
  // The glass of the fake scene: center at 200,200 and radius 100.
  const point = (type: string, x: number, y: number) =>
    canvas().dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1 }));
  const key = (name: string) => {
    const event = new KeyboardEvent('keydown', { key: name, cancelable: true });
    canvas().dispatchEvent(event);
    return event.defaultPrevented;
  };

  afterEach(() => vi.restoreAllMocks());

  it('shows how much is missing, and then the globe', async () => {
    let finish!: () => void;
    setTable();
    props.theater.open.mockImplementation((_, progress) => {
      progress(0.426);
      return new Promise((done) => (finish = () => done(props.scene)));
    });
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    fixture = TestBed.createComponent(Stage);
    await fixture.whenStable();
    expect(page().querySelector('p')!.textContent).toBe('Acendendo as luzes: 43%');
    point('pointerdown', 200, 200);
    expect(props.scene.glass).not.toHaveBeenCalled();
    finish();
    await fixture.whenStable();
    expect(page().querySelector('p')).toBeNull();
    expect(canvas().classList).toContain('ready');
  });

  it('shows a photo where the globe cannot be drawn', async () => {
    setTable();
    props.theater.open.mockRejectedValue(new Error('no 3D'));
    fixture = TestBed.createComponent(Stage);
    await fixture.whenStable();
    expect(page().querySelector('p')!.textContent).toContain('aqui fica uma foto dele');
    expect(page().querySelector('picture')!.classList).toContain('sharp');
  });

  it('draws at each frame, with the time that passed', async () => {
    await raise();
    const advance = vi.spyOn(desk, 'advance');
    frame(1000);
    frame(1016);
    expect(advance.mock.calls).toEqual([[0], [0.016]]);
    expect(props.scene.draw).toHaveBeenCalledTimes(2);
    expect(props.scene.freeze).toHaveBeenCalledExactlyOnceWith(null);
    vi.spyOn(window, 'cancelAnimationFrame');
    fixture.destroy();
    expect(window.cancelAnimationFrame).toHaveBeenCalledWith(7);
    expect(props.scene.dispose).toHaveBeenCalledOnce();
  });

  it('turns the village with the finger', async () => {
    await raise();
    const turn = vi.spyOn(desk.show, 'turn');
    const letGo = vi.spyOn(desk.show, 'letGo');
    point('pointermove', 180, 200);
    expect(turn).not.toHaveBeenCalled();
    point('pointerdown', 200, 200);
    point('pointermove', 250, 210);
    point('pointerup', 250, 210);
    point('pointerup', 250, 210);
    expect(turn).toHaveBeenCalledExactlyOnceWith(0.55, expect.any(Number));
    expect(letGo).toHaveBeenCalledOnce();
  });

  it('lets go when the system takes the finger away', async () => {
    await raise();
    const letGo = vi.spyOn(desk.show, 'letGo');
    point('pointerdown', 200, 200);
    point('pointercancel', 200, 200);
    expect(letGo).toHaveBeenCalledOnce();
  });

  it('turns and shakes with the keyboard', async () => {
    await raise();
    const turn = vi.spyOn(desk.show, 'turn');
    const shake = vi.spyOn(desk, 'shake');
    key('ArrowLeft');
    key('ArrowRight');
    expect(turn.mock.calls.map(([angle]) => Math.sign(angle))).toEqual([-1, 1]);
    expect(key('Tab')).toBe(false);
    expect(key(' ')).toBe(true);
    expect(key('Enter')).toBe(true);
    expect(shake).toHaveBeenCalledTimes(2);
  });

  it('opens the gift when the glass is clean enough', async () => {
    await raise(GIFT);
    expect(props.scene.freeze).toHaveBeenLastCalledWith(desk.frost);
    point('pointerdown', 110, 120);
    point('pointermove', 290, 120);
    point('pointerup', 290, 120);
    expect(desk.step()).toBe('arrival');
    expect(desk.frost!.cleared).toBeGreaterThan(0.05);
    point('pointerdown', 100, 110);
    for (let y = 110; y < 240; y += 8) point('pointermove', (y / 8) % 2 < 1 ? 290 : 110, y);
    point('pointerup', 200, 240);
    expect(desk.step()).toBe('opened');

    frame(1000);
    frame(1500);
    expect(props.scene.freeze).toHaveBeenLastCalledWith(desk.frost);
    frame(9000);
    expect(props.scene.freeze).toHaveBeenLastCalledWith(null);
    point('pointerdown', 200, 200);
    point('pointermove', 210, 200);
    expect(desk.advance(0).pose.spin).toBeGreaterThan(0);
  });

  it('opens the gift with the keyboard', async () => {
    await raise(GIFT);
    key('Enter');
    expect(desk.step()).toBe('opened');
  });
});

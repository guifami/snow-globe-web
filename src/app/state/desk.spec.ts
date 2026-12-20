import { TestBed } from '@angular/core/testing';
import { unwrap } from '../domain/gift';
import { Scene } from '../ports/theater';
import { GIFT, props, setTable } from '../testing/props';
import { Desk } from './desk';

const settle = async (milliseconds = 500) => {
  TestBed.tick();
  await vi.advanceTimersByTimeAsync(milliseconds);
};

describe('Desk', () => {
  let desk: Desk;
  const sit = (...table: Parameters<typeof setTable>) => {
    setTable(...table);
    desk = TestBed.inject(Desk);
  };

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  describe('making a globe', () => {
    beforeEach(() => sit());

    it('starts with a Merry Christmas for anybody', () => {
      expect(desk.step()).toBe('workshop');
      expect(desk.plate()).toBe('Feliz Natal');
      expect(desk.frost).toBeNull();
      expect(desk.level().name).toBe('Exagerado');
      expect(desk.tune().title).toBe('Noite Feliz');
    });

    it('cuts the name in the plate, with the year', () => {
      desk.scene.set(props.scene as Scene);
      desk.change({ to: ' Ana ' });
      TestBed.tick();
      expect(props.scene.engrave).toHaveBeenLastCalledWith(
        'Ana',
        `Natal de ${new Date().getFullYear()}`,
      );
    });

    it('waits for the end of the typing to teach the name to the snow', async () => {
      const spell = vi.spyOn(desk.show, 'spell');
      for (const to of ['A', 'An', 'Ana']) {
        desk.change({ to });
        await settle(100);
      }
      expect(props.typesetter.set).not.toHaveBeenCalled();
      await settle();
      expect(props.typesetter.set).toHaveBeenCalledExactlyOnceWith(['Ana']);
      expect(spell.mock.calls[0][0]!.length).toBeGreaterThan(100);
    });

    it('forgets a name that changed while it was being drawn', async () => {
      const spell = vi.spyOn(desk.show, 'spell');
      let deliver!: () => void;
      props.typesetter.set.mockImplementationOnce(
        () =>
          new Promise(
            (done) =>
              (deliver = () => done({ width: 1, height: 1, ink: new Uint8ClampedArray(1) })),
          ),
      );
      await settle();
      desk.change({ to: 'Bia' });
      deliver();
      await Promise.resolve();
      expect(spell).not.toHaveBeenCalled();
    });

    it('puts everything in the link', () => {
      desk.change(GIFT);
      const { origin, hash, pathname } = new URL(desk.link());
      expect(origin + pathname).toBe(location.origin + '/');
      expect(unwrap(hash)).toEqual(GIFT);
    });

    it('winds the music box, changes the song and the orchestra, and stops', async () => {
      desk.wind();
      await settle();
      expect(props.orchestra.play).toHaveBeenLastCalledWith(desk.tune(), 3);
      desk.nextTune();
      desk.change({ level: 4 });
      await settle();
      expect(desk.tune().title).toBe('Bate o Sino');
      expect(props.orchestra.play).toHaveBeenLastCalledWith(desk.tune(), 4);
      desk.nextTune();
      desk.nextTune();
      expect(desk.gift().tune).toBe(0);
      desk.wind();
      props.orchestra.stop.mockClear();
      await settle();
      expect(props.orchestra.stop).toHaveBeenCalled();
    });

    it('shakes in silence, or with the sound of the water when there is music', () => {
      const shake = vi.spyOn(desk.show, 'shake');
      desk.shake();
      expect(shake).toHaveBeenCalledWith(0.85, 1);
      expect(props.orchestra.swirl).not.toHaveBeenCalled();
      desk.wind();
      desk.shake(0.5, -1);
      expect(props.orchestra.swirl).toHaveBeenCalledWith(0.5);
    });

    it('feels the phone move after the first shake', () => {
      const shake = vi.spyOn(desk.show, 'shake');
      desk.shake();
      const [shaken] = props.motion.listen.mock.calls[0];
      shaken(0.7, -1);
      expect(shake).toHaveBeenLastCalledWith(0.7, -1);
    });

    it('runs the show at the beat of the music', () => {
      const advance = vi.spyOn(desk.show, 'advance');
      props.orchestra.pulse.mockReturnValue(12);
      expect(desk.advance(0.02).time).toBeCloseTo(0.02);
      expect(advance).toHaveBeenCalledWith(0.02, 12);
    });

    it('takes a picture, once there is something to see', async () => {
      await desk.photograph();
      desk.scene.set(props.scene as Scene);
      await desk.photograph();
      expect(props.courier.keep).not.toHaveBeenCalled();
      const moment = desk.advance(0.1);
      await desk.photograph();
      expect(props.scene.photograph).toHaveBeenCalledWith(moment);
      expect(props.courier.keep).toHaveBeenCalledWith(expect.any(Blob), 'natal-exagerado.jpg');
    });

    it('hands the link to the courier', async () => {
      expect(desk.shares).toBe(true);
      expect(await desk.share()).toBe('shared');
      expect(props.courier.share).toHaveBeenLastCalledWith(
        'Tem um Natal dentro deste link:',
        desk.link(),
      );
      desk.change({ to: 'Ana' });
      await desk.share();
      expect(props.courier.share).toHaveBeenLastCalledWith(
        'Ana, tem um Natal dentro deste link:',
        desk.link(),
      );
      expect(await desk.copy()).toBe('copied');
      expect(props.courier.copy).toHaveBeenCalledWith(desk.link());
    });

    it('has nothing to open', () => {
      desk.open();
      expect(desk.step()).toBe('workshop');
    });

    it('stops the music when the page closes', () => {
      props.orchestra.stop.mockClear();
      TestBed.resetTestingModule();
      expect(props.orchestra.stop).toHaveBeenCalled();
    });
  });

  describe('receiving a globe', () => {
    beforeEach(() => sit(GIFT));

    it('arrives frozen, in silence and in the dark', async () => {
      const shake = vi.spyOn(desk.show, 'shake');
      await settle();
      expect(desk.step()).toBe('arrival');
      expect(desk.frost!.cleared).toBe(0);
      expect(desk.playing()).toBe(false);
      expect(desk.gift()).toEqual(GIFT);
      expect(shake).not.toHaveBeenCalled();
    });

    it('opens with lights, music and snow, only once', () => {
      const wake = vi.spyOn(desk.show, 'wake');
      const shake = vi.spyOn(desk.show, 'shake');
      desk.open();
      desk.open();
      expect(desk.step()).toBe('opened');
      expect(desk.playing()).toBe(true);
      expect(desk.frost!.step(0.1)).toBe(true);
      expect(wake).toHaveBeenCalledOnce();
      expect(shake).toHaveBeenCalledOnce();
    });

    it('becomes a workshop for who wants to make another', () => {
      desk.open();
      desk.startOver();
      expect(desk.step()).toBe('workshop');
      expect(desk.gift()).toEqual({ to: '', from: '', message: '', level: 4, tune: 1 });
      expect(location.hash).toBe('');
    });
  });

  it('counts the flakes by the size of the screen', () => {
    sit();
    const many = desk.advance(0).flakes.length;
    TestBed.resetTestingModule();
    setTable();
    window.matchMedia = ((query: string) => ({
      matches: query.includes('max-width'),
    })) as typeof window.matchMedia;
    expect(TestBed.inject(Desk).advance(0).flakes.length).toBeLessThan(many);
  });
});

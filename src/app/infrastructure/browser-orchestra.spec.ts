import { TestBed } from '@angular/core/testing';
import { TUNES } from '../domain/tunes';
import { BrowserOrchestra } from './browser-orchestra';

/** Writes down what was asked from the speaker, without making a sound. */
class FakeContext {
  static all: FakeContext[] = [];
  currentTime = 0;
  sampleRate = 100;
  destination = { name: 'speaker' };
  oscillators: { type: string; frequency: ReturnType<typeof param>; start: number }[] = [];
  noises: number[] = [];
  gains: ReturnType<typeof param>[] = [];
  resume = vi.fn(async () => undefined);
  suspend = vi.fn(async () => undefined);

  constructor() {
    FakeContext.all.push(this);
  }

  createGain() {
    const gain = param();
    this.gains.push(gain);
    return { gain, connect: vi.fn() };
  }
  createDynamicsCompressor = () => ({ connect: vi.fn() });
  createConvolver = () => ({ buffer: null, connect: vi.fn() });
  createBiquadFilter = () => ({ type: '', frequency: param(), Q: param(), connect: vi.fn() });
  createBuffer = (_: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  });
  createBufferSource = () => ({
    buffer: null,
    connect: vi.fn(),
    start: (at: number) => this.noises.push(at),
  });
  createOscillator = () => {
    const tone = { type: '', frequency: param(), detune: param(), start: -1 };
    this.oscillators.push(tone);
    return {
      ...tone,
      set type(type: string) {
        tone.type = type;
      },
      connect: vi.fn(),
      start: (at: number) => (tone.start = at),
      stop: vi.fn(),
    };
  };
}

function param() {
  return {
    value: 0,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  };
}

describe('BrowserOrchestra', () => {
  const [silentNight, jingleBells] = TUNES;
  let orchestra: BrowserOrchestra;
  const speaker = () => FakeContext.all[0];

  beforeEach(() => {
    vi.useFakeTimers();
    FakeContext.all = [];
    Object.assign(window, { AudioContext: FakeContext });
    TestBed.configureTestingModule({ providers: [BrowserOrchestra] });
    orchestra = TestBed.inject(BrowserOrchestra);
  });
  afterEach(() => vi.useRealTimers());

  const listen = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.07) {
      speaker().currentTime += 0.07;
      vi.advanceTimersByTime(70);
    }
  };

  it('does not touch the speaker before the first sound', () => {
    expect(FakeContext.all).toHaveLength(0);
    expect(orchestra.pulse()).toBeNull();
    orchestra.stop();
    expect(FakeContext.all).toHaveLength(0);
  });

  it('plays the first notes at once and the others in their time', () => {
    orchestra.play(silentNight, 0);
    const soon = speaker().oscillators.length;
    expect(soon).toBeGreaterThan(0);
    expect(speaker().resume).toHaveBeenCalled();
    listen(4);
    const starts = speaker().oscillators.map(({ start }) => start);
    expect(starts.length).toBeGreaterThan(soon * 3);
    expect(Math.max(...starts)).toBeLessThan(4.6);
    expect(new Set(speaker().oscillators.map(({ type }) => type))).toEqual(new Set(['sine']));
  });

  it('goes around forever', () => {
    orchestra.play(silentNight, 0);
    listen(50);
    const before = speaker().oscillators.length;
    listen(5);
    expect(speaker().oscillators.length).toBeGreaterThan(before);
  });

  it('counts the beats for the lamps', () => {
    orchestra.play(jingleBells, 1);
    expect(orchestra.pulse()).toBe(0);
    listen(10);
    expect(orchestra.pulse()).toBeCloseTo((10 * 168) / 60 / 2, 0);
  });

  it('calls bells, strings and a drum without starting the song again', () => {
    orchestra.play(jingleBells, 0);
    listen(3);
    const beat = orchestra.pulse();
    orchestra.play(jingleBells, 4);
    expect(orchestra.pulse()).toBe(beat);
    listen(3);
    expect(speaker().noises.length).toBeGreaterThan(3);
    expect(speaker().oscillators.some(({ type }) => type === 'triangle')).toBe(true);
  });

  it('starts another song from its first note', () => {
    orchestra.play(silentNight, 0);
    listen(5);
    orchestra.play(jingleBells, 0);
    expect(orchestra.pulse()).toBe(0);
    expect(FakeContext.all).toHaveLength(1);
  });

  it('stops', () => {
    orchestra.play(silentNight, 0);
    orchestra.stop();
    const before = speaker().oscillators.length;
    listen(2);
    expect(speaker().oscillators).toHaveLength(before);
    expect(orchestra.pulse()).toBeNull();
    expect(speaker().gains[0].setTargetAtTime).toHaveBeenLastCalledWith(0, 0, 0.12);
  });

  it('makes the sound of the water, also without music', () => {
    orchestra.swirl(0.5);
    expect(speaker().noises).toEqual([0]);
  });

  it('waits while the tab is hidden', () => {
    orchestra.play(silentNight, 0);
    const hide = (hidden: boolean) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    hide(true);
    expect(speaker().suspend).toHaveBeenCalledOnce();
    speaker().resume.mockClear();
    hide(false);
    expect(speaker().resume).toHaveBeenCalledOnce();
  });
});

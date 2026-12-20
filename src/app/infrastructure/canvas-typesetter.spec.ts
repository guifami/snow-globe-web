import { TestBed } from '@angular/core/testing';
import { CanvasTypesetter } from './canvas-typesetter';

describe('CanvasTypesetter', () => {
  const pen = {
    font: '',
    measureText: vi.fn((text: string) => ({ width: text.length * 60 })),
    fillText: vi.fn(),
    getImageData: vi.fn((_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4).map((_, i) => (i % 4 === 3 ? 200 : 9)),
    })),
  };
  const load = vi.fn(async () => []);

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(document, 'fonts', { value: { load }, configurable: true });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never);
    TestBed.configureTestingModule({ providers: [CanvasTypesetter] });
  });

  it('waits for the font, draws in the middle and gives back only the ink', async () => {
    const { width, height, ink } = await TestBed.inject(CanvasTypesetter).set(['Ana']);
    expect(load).toHaveBeenCalled();
    expect(ink).toHaveLength(width * height);
    expect(ink.every((value) => value === 200)).toBe(true);
    expect(pen.fillText).toHaveBeenCalledExactlyOnceWith('Ana', width / 2, height / 2);
    expect(pen.font).toContain('270px');
  });

  it('draws two lines, smaller', async () => {
    const { height } = await TestBed.inject(CanvasTypesetter).set(['Maria', 'Clara']);
    const [[, , first], [, , second]] = pen.fillText.mock.calls;
    expect(first + second).toBeCloseTo(height);
    expect(second - first).toBeGreaterThan(150);
    expect(pen.font).toContain('205px');
  });

  it('shrinks a name that does not fit', async () => {
    await TestBed.inject(CanvasTypesetter).set(['Maximilianoooo']);
    expect(Number(/(\d+)px/.exec(pen.font)![1])).toBeLessThan(120);
  });
});

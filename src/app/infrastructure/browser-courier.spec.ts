import { TestBed } from '@angular/core/testing';
import { BrowserCourier } from './browser-courier';

describe('BrowserCourier', () => {
  const share = vi.fn();
  const writeText = vi.fn();
  const courier = () => {
    TestBed.configureTestingModule({ providers: [BrowserCourier] });
    return TestBed.inject(BrowserCourier);
  };

  beforeEach(() => {
    share.mockReset().mockResolvedValue(undefined);
    writeText.mockReset().mockResolvedValue(undefined);
    Object.assign(navigator, { share });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  it('uses the share menu of the system', async () => {
    const sut = courier();
    expect(sut.shares).toBe(true);
    expect(await sut.share('Oi', 'https://a.b/')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ text: 'Oi', url: 'https://a.b/' });
  });

  it('respects who closed the menu', async () => {
    share.mockRejectedValue(new DOMException('', 'AbortError'));
    expect(await courier().share('Oi', 'x')).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies the link when the menu does not open', async () => {
    share.mockRejectedValue(new Error('no'));
    expect(await courier().share('Oi', 'https://a.b/')).toBe('copied');
    expect(writeText).toHaveBeenCalledWith('https://a.b/');
  });

  it('says when it cannot copy', async () => {
    writeText.mockRejectedValue(new Error('no'));
    expect(await courier().copy('x')).toBe('failed');
  });

  it('knows when there is no menu', () => {
    Object.assign(navigator, { share: undefined });
    expect(courier().shares).toBe(false);
  });

  it('saves the picture and cleans after', () => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => 'blob:1');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect([this.href, this.download]).toEqual(['blob:1', 'a.jpg']);
    });
    courier().keep(new Blob(['x']), 'a.jpg');
    expect(click).toHaveBeenCalledOnce();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
    vi.useRealTimers();
  });
});

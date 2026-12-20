import { TestBed } from '@angular/core/testing';
import { LEVELS } from '../../domain/exaggeration';
import { setTable } from '../../testing/props';
import { Dial } from './dial';

describe('Dial', () => {
  it('lights one more lamp at each step and says what it means', async () => {
    setTable();
    const fixture = TestBed.createComponent(Dial);
    fixture.componentRef.setInput('levels', LEVELS);
    fixture.componentRef.setInput('value', 1);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const lamps = () => page.querySelectorAll('i.on').length;
    expect(lamps()).toBe(2);
    expect(page.querySelector('output')!.textContent).toBe('Bonito');

    const range = page.querySelector('input')!;
    expect(range.max).toBe('4');
    range.value = '4';
    range.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(4);
    expect(lamps()).toBe(5);
    expect(range.getAttribute('aria-valuetext')).toBe('Visto do espaço');
    expect(page.querySelector('p')!.textContent).toBe(LEVELS[4].remark);
  });
});

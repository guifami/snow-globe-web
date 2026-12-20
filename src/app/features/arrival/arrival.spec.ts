import { TestBed } from '@angular/core/testing';
import { Gift } from '../../domain/gift';
import { Desk } from '../../state/desk';
import { GIFT, setTable } from '../../testing/props';
import { Arrival } from './arrival';

describe('Arrival', () => {
  const receive = async (gift: Gift) => {
    setTable(gift);
    const fixture = TestBed.createComponent(Arrival);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const press = async (text: string) => {
      [...page.querySelectorAll('button')].find((b) => b.textContent!.includes(text))!.click();
      await fixture.whenStable();
    };
    return { page, press, desk: TestBed.inject(Desk) };
  };

  it('invites to wipe the glass, and shows the message after', async () => {
    const { page, press, desk } = await receive(GIFT);
    expect(page.textContent).toContain('Bento mandou um Natal para você.');
    expect(page.textContent).not.toContain('Feliz Natal!');
    await press('Abrir sem passar o dedo');
    expect(desk.step()).toBe('opened');
    expect(page.querySelector('blockquote')!.textContent).toBe('Feliz Natal!');
    expect(page.querySelector('.from')!.textContent).toBe('Bento');
  });

  it('shakes, stops the music and goes to the workshop', async () => {
    const { press, desk } = await receive(GIFT);
    await press('Abrir');
    const shake = vi.spyOn(desk, 'shake');
    await press('Agitar');
    expect(shake).toHaveBeenCalledOnce();
    await press('Parar a música');
    expect(desk.playing()).toBe(false);
    await press('Dar corda');
    expect(desk.playing()).toBe(true);
    await press('Fazer um para alguém');
    expect(desk.step()).toBe('workshop');
  });

  it('works with nothing written', async () => {
    const { page, press } = await receive({ ...GIFT, to: '', from: '', message: '' });
    expect(page.textContent).toContain('Alguém mandou um Natal para você.');
    expect(page.querySelector('.to')!.textContent).toBe('Oi');
    await press('Abrir');
    expect(page.querySelector('.to')!.textContent).toBe('Feliz Natal');
    expect(page.querySelector('blockquote')).toBeNull();
    expect(page.querySelector('.from')).toBeNull();
  });
});

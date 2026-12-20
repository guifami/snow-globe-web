import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Scene } from '../../ports/theater';
import { Desk } from '../../state/desk';
import { props, setTable } from '../../testing/props';
import { Workshop } from './workshop';

describe('Workshop', () => {
  let fixture: ComponentFixture<Workshop>;
  let desk: Desk;
  const page = () => fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page().querySelectorAll('button')].find((b) => b.textContent!.includes(text))!;

  beforeEach(async () => {
    setTable();
    HTMLDialogElement.prototype.showModal = vi.fn();
    fixture = TestBed.createComponent(Workshop);
    desk = TestBed.inject(Desk);
    await fixture.whenStable();
  });

  it('puts the name on the button as it is typed', async () => {
    expect(button('Mandar').textContent).toContain('Mandar para alguém');
    const name = page().querySelector<HTMLInputElement>('.name')!;
    name.value = 'Ana';
    name.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(desk.plate()).toBe('Ana');
    expect(button('Mandar').textContent).toContain('Mandar para Ana');
  });

  it('shakes with the button and with Enter', () => {
    const shake = vi.spyOn(desk, 'shake');
    button('Agitar').click();
    page()
      .querySelector('.name')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(shake).toHaveBeenCalledTimes(2);
  });

  it('turns the dial', () => {
    const range = page().querySelector<HTMLInputElement>('input[type=range]')!;
    range.value = '0';
    range.dispatchEvent(new Event('input'));
    expect(desk.level().name).toBe('Discreto');
  });

  it('winds the music box and changes the song', async () => {
    button('Dar corda').click();
    await fixture.whenStable();
    button('Noite Feliz').click();
    await fixture.whenStable();
    expect(button('Bate o Sino')).toBeTruthy();
    button('Parar').click();
    await fixture.whenStable();
    expect(button('Dar corda').getAttribute('aria-pressed')).toBe('false');
  });

  it('only takes a picture after the lights are on', async () => {
    const photograph = vi.spyOn(desk, 'photograph').mockResolvedValue();
    expect(button('Salvar foto').disabled).toBe(true);
    desk.scene.set(props.scene as Scene);
    await fixture.whenStable();
    button('Salvar foto').click();
    expect(photograph).toHaveBeenCalledOnce();
  });

  it('opens the card', () => {
    button('Mandar').click();
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce();
  });
});

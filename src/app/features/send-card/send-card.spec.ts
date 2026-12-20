import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Desk } from '../../state/desk';
import { props, setTable } from '../../testing/props';
import { SendCard } from './send-card';

describe('SendCard', () => {
  let fixture: ComponentFixture<SendCard>;
  const page = () => fixture.nativeElement as HTMLElement;
  const news = () => page().querySelector('.news')!.textContent;
  const press = async (text: string) => {
    [...page().querySelectorAll('button')].find((b) => b.textContent!.includes(text))!.click();
    await fixture.whenStable();
  };
  const type = async (selector: string, value: string) => {
    const field = page().querySelector<HTMLInputElement>(selector)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    setTable();
  });
  const open = async () => {
    fixture = TestBed.createComponent(SendCard);
    await fixture.whenStable();
    fixture.componentInstance.open();
  };

  it('writes the message and who sends it', async () => {
    await open();
    await type('#message', 'Feliz Natal!');
    await type('#from', 'Bento');
    expect(TestBed.inject(Desk).gift()).toMatchObject({ message: 'Feliz Natal!', from: 'Bento' });
    expect(page().querySelector('.left')).toBeNull();
  });

  it('warns when the paper is ending', async () => {
    await open();
    await type('#message', 'a'.repeat(150));
    expect(page().querySelector('.left')!.textContent).toBe('Faltam 30 letras');
    await type('#message', 'a'.repeat(179));
    expect(page().querySelector('.left')!.textContent).toBe('Falta 1 letra');
  });

  it('shares or copies, and tells what happened', async () => {
    await open();
    await press('Compartilhar');
    expect(news()).toBe('Pronto, foi.');
    await press('Copiar');
    expect(news()).toContain('Link copiado');
    await type('#from', 'B');
    expect(news()).toBe('');
    props.courier.share.mockResolvedValueOnce('cancelled');
    await press('Compartilhar');
    expect(news()).toBe('');
  });

  it('shows the link when it cannot copy', async () => {
    props.courier.shares = false;
    await open();
    expect(page().textContent).not.toContain('Compartilhar');
    props.courier.copy.mockResolvedValueOnce('failed');
    await press('Copiar');
    expect(page().querySelector<HTMLInputElement>('.link')!.value).toBe(
      TestBed.inject(Desk).link(),
    );
    fixture.componentInstance.open();
    await fixture.whenStable();
    expect(page().querySelector('.link')).toBeNull();
  });

  it('closes with the button and outside of the paper, not inside', async () => {
    await open();
    const close = vi.mocked(HTMLDialogElement.prototype.close);
    page().querySelector('h2')!.click();
    expect(close).not.toHaveBeenCalled();
    page().querySelector<HTMLButtonElement>('.close')!.click();
    expect(close).toHaveBeenCalledOnce();
    page().querySelector('dialog')!.click();
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('does not reload the page with Enter', async () => {
    await open();
    const submit = new Event('submit', { cancelable: true });
    page().querySelector('form')!.dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(true);
  });
});

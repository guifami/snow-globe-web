import { TestBed } from '@angular/core/testing';
import { App, REPOSITORY } from './app';
import { Desk } from './state/desk';
import { GIFT, setTable } from './testing/props';

describe('App', () => {
  beforeEach(() => vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1));
  afterEach(() => vi.restoreAllMocks());

  it('starts in the workshop and shows where the code is', async () => {
    setTable();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('app-workshop')).toBeTruthy();
    expect(page.querySelector('a')!.href).toBe(REPOSITORY);
  });

  it('starts with the gift for who received a link', async () => {
    setTable(GIFT);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('app-arrival')).toBeTruthy();
    TestBed.inject(Desk).startOver();
    await fixture.whenStable();
    expect(page.querySelector('app-workshop')).toBeTruthy();
  });
});

import { EMPTY, Gift, MESSAGE_LIMIT, NAME_LIMIT, unwrap, wrap } from './gift';

const GIFT: Gift = {
  to: 'Vó Conceição',
  from: 'João',
  message: 'Com muito ❄️ e rabanada!',
  level: 4,
  tune: 2,
};
const raw = (value: unknown) =>
  'para=' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))));

describe('gift in a link', () => {
  it('opens exactly what was closed, with accents and emoji', () => {
    expect(unwrap(`#${wrap(GIFT)}`)).toEqual(GIFT);
  });

  it('only uses letters that a link can have', () => {
    for (let i = 0; i < 60; i++)
      expect(wrap({ ...GIFT, message: '~?>'.repeat(i) })).toMatch(/^para=[\w-]+$/);
  });

  it('cleans the spaces and cuts what is too long', () => {
    const gift = unwrap(
      wrap({ ...EMPTY, to: ` a  b ${'x'.repeat(50)}`, message: '❄'.repeat(400) }),
    )!;
    expect(gift.to).toHaveLength(NAME_LIMIT);
    expect(gift.to.startsWith('a b x')).toBe(true);
    expect([...gift.message]).toHaveLength(MESSAGE_LIMIT);
  });

  it.each(['', '#', '#outra-coisa', '#para=', '#para=%%%', '#para=YWJj', '#para=bnVsbA'])(
    'gives nothing for "%s"',
    (hash) => {
      expect(unwrap(hash)).toBeNull();
    },
  );

  it('does not trust what someone wrote by hand in the link', () => {
    expect(unwrap(raw([{}, 7, null, 99, -1]))).toEqual(EMPTY);
    expect(unwrap(raw(['Ana', 'Bia', 'Oi', 1.5, '2']))).toEqual({
      ...EMPTY,
      to: 'Ana',
      from: 'Bia',
      message: 'Oi',
    });
  });
});

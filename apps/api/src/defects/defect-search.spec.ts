import { matchesSearch, parseSearchTerm } from './defect-search';

const checkout = { id: 'DEF-1', title: 'Checkout fails on save', description: 'upload times out after 30 seconds' };
const login = { id: 'DEF-1042', title: 'Login error', description: 'x' };
const hits = (defect: { id: string; title: string; description: string }, term: string) =>
  matchesSearch(defect, parseSearchTerm(term));

describe('defect-search', () => {
  it('AC1: matches the title and not other defects', () => {
    expect(hits(checkout, 'Checkout fails on save')).toBe(true);
    expect(hits(login, 'Checkout fails on save')).toBe(false);
  });
  it('AC2: matches the defect id', () => {
    expect(hits(login, 'DEF-1042')).toBe(true);
  });
  it('AC3: matches the description', () => {
    expect(hits(checkout, 'upload times out')).toBe(true);
  });
  it('AC4: matches partial words', () => {
    expect(hits(checkout, 'Checkout fai')).toBe(true);
  });
  it('AC5: never searches comments', () => {
    const withComment = { ...checkout, comments: ['reproduces only in Safari'] };
    expect(hits(withComment, 'Safari')).toBe(false);
  });
  it('AC7: is case-insensitive', () => {
    expect(hits(checkout, 'checkout')).toBe(true);
    expect(hits(checkout, 'CHECKOUT')).toBe(true);
  });
  it('AC8: needs every word, in any order', () => {
    expect(hits(checkout, 'save checkout')).toBe(true);
    expect(hits(checkout, 'save missing')).toBe(false);
  });
  it('treats a blank term as no search', () => {
    expect(parseSearchTerm('   ')).toEqual([]);
    expect(parseSearchTerm(undefined)).toEqual([]);
  });
});

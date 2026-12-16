import { TestBed } from '@angular/core/testing';
import { PluralPipe } from './plural.pipe';

describe('PluralPipe', () => {
  function setup() {
    const pipe = TestBed.runInInjectionContext(() => new PluralPipe());

    return { pipe };
  }

  it.each([
    [1, '1 station'],
    [0, '0 stations'],
    [3, '3 stations'],
  ])('writes %i as %s', (count, text) => {
    const { pipe } = setup();

    expect(pipe.transform(count, 'station')).toBe(text);
  });

  it('groups thousands', () => {
    const { pipe } = setup();

    expect(pipe.transform(10000, 'station')).toBe('10,000 stations');
  });
});

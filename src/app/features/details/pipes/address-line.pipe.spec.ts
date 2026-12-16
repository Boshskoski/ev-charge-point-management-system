import { station } from '@core/testing/station.fixtures';
import { AddressLinePipe } from './address-line.pipe';

describe('AddressLinePipe', () => {
  const oslo = { address: 'Street 1', postCode: '0150', town: 'Oslo', country: 'Norway' };

  it('joins street, post code with town, state and country', () => {
    expect(
      new AddressLinePipe().transform(station({ ...oslo, stateOrProvince: 'Oslo County' })),
    ).toBe('Street 1, 0150 Oslo, Oslo County, Norway');
  });

  it.each([
    ['repeats the town', 'Oslo'],
    ['is missing', null],
  ])('leaves out the state when it %s', (_, state) => {
    expect(new AddressLinePipe().transform(station({ ...oslo, stateOrProvince: state }))).toBe(
      'Street 1, 0150 Oslo, Norway',
    );
  });
});

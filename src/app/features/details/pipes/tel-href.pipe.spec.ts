import { TelHrefPipe } from './tel-href.pipe';

describe('TelHrefPipe', () => {
  it.each(['+47 000 00 000', '+4700000000'])(
    'builds a tel link without spaces from %s',
    (phoneNumber) => {
      expect(new TelHrefPipe().transform(phoneNumber)).toBe('tel:+4700000000');
    },
  );
});

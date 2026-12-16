import { ChargePointStatus } from '@features/details/enums/charge-point-status.enum';
import { ChargePointStatusColorPipe } from './charge-point-status-color.pipe';

describe('ChargePointStatusColorPipe', () => {
  it.each([
    [ChargePointStatus.Available, 'success'],
    [ChargePointStatus.Preparing, 'warning'],
  ])('shows %s in the %s colour', (status, color) => {
    expect(new ChargePointStatusColorPipe().transform(status)).toBe(color);
  });
});

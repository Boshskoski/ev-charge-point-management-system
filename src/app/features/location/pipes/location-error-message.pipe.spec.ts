import { LOCATION_ERROR_MESSAGES } from '@features/location/constants/location-error-messages.const';
import { LocationErrorMessagePipe } from './location-error-message.pipe';

describe('LocationErrorMessagePipe', () => {
  it('shows the message of the error', () => {
    expect(new LocationErrorMessagePipe().transform('timeout')).toBe(
      LOCATION_ERROR_MESSAGES.timeout,
    );
  });

  it('shows nothing without an error', () => {
    expect(new LocationErrorMessagePipe().transform(undefined)).toBe('');
  });
});

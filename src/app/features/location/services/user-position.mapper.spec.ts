import { TestBed } from '@angular/core/testing';
import { geolocationError, geolocationPosition, userPosition } from '@features/location/testing/location.fixtures';
import { UserPositionMapper } from './user-position.mapper';

describe('UserPositionMapper', () => {
  const PERMISSION_DENIED = 1;
  const POSITION_UNAVAILABLE = 2;
  const TIMEOUT = 3;

  function setup() {
    const mapper = TestBed.inject(UserPositionMapper);

    return { mapper };
  }

  it('keeps the coordinates and the accuracy of a browser position', () => {
    const { mapper } = setup();

    expect(mapper.geolocationPositionToUi(geolocationPosition())).toEqual(userPosition());
  });

  it.each([
    ['denied', PERMISSION_DENIED],
    ['unavailable', POSITION_UNAVAILABLE],
    ['timeout', TIMEOUT],
  ])('maps a browser error to %s on a secure page', (kind, code) => {
    const { mapper } = setup();

    expect(mapper.geolocationErrorToUi(geolocationError(code), true).kind).toBe(kind);
  });

  it('maps a refused permission on a page that is not secure to insecure', () => {
    const { mapper } = setup();

    expect(mapper.geolocationErrorToUi(geolocationError(PERMISSION_DENIED), false).kind).toBe(
      'insecure',
    );
  });
});

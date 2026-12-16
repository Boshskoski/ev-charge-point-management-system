import { TestBed } from '@angular/core/testing';
import { LOCATION_CONFIG } from '@features/location/constants/location-config.const';
import { geolocationError, geolocationPosition, userPosition } from '@features/location/testing/location.fixtures';
import { GEOLOCATION } from '@features/location/tokens/geolocation.token';
import { GeolocationService } from './geolocation.service';

describe('GeolocationService', () => {
  const PERMISSION_DENIED = 1;
  const POSITION_UNAVAILABLE = 2;
  const TIMEOUT = 3;

  function setup(geolocation: Partial<Geolocation> | undefined): GeolocationService {
    TestBed.configureTestingModule({
      providers: [{ provide: GEOLOCATION, useValue: geolocation }],
    });
    return TestBed.inject(GeolocationService);
  }

  function deviceAt(position: GeolocationPosition) {
    return { getCurrentPosition: vi.fn((success: PositionCallback) => success(position)) };
  }

  function deviceFailingWith(code: number) {
    return {
      getCurrentPosition: vi.fn((_: PositionCallback, failure?: PositionErrorCallback | null) =>
        failure?.(geolocationError(code)),
      ),
    };
  }

  it('resolves the position of the device', async () => {
    const service = setup(deviceAt(geolocationPosition()));

    expect(await service.getCurrentPosition()).toEqual(userPosition());
  });

  it('asks the device with the configured accuracy, timeout and cache age', async () => {
    const device = deviceAt(geolocationPosition());

    await setup(device).getCurrentPosition();

    expect(device.getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      LOCATION_CONFIG.positionOptions,
    );
  });

  it('fails with unsupported when the browser has no geolocation', async () => {
    const service = setup(undefined);

    await expect(service.getCurrentPosition()).rejects.toMatchObject({ kind: 'unsupported' });
  });

  it.each([
    ['denied', PERMISSION_DENIED],
    ['unavailable', POSITION_UNAVAILABLE],
    ['timeout', TIMEOUT],
  ])('fails with %s when the device reports error code %i', async (kind, code) => {
    const service = setup(deviceFailingWith(code));

    await expect(service.getCurrentPosition()).rejects.toMatchObject({ kind });
  });

  it('fails with insecure when the permission is refused on a page that is not secure', async () => {
    vi.spyOn(window, 'isSecureContext', 'get').mockReturnValue(false);
    const service = setup(deviceFailingWith(PERMISSION_DENIED));

    await expect(service.getCurrentPosition()).rejects.toMatchObject({ kind: 'insecure' });
  });
});

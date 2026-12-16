import { TestBed } from '@angular/core/testing';
import { LocationError } from '@features/location/errors/location.error';
import { UserPosition } from '@features/location/models/ui/user-position.ui';
import { GeolocationService } from '@features/location/services/geolocation.service';
import { userPosition } from '@features/location/testing/location.fixtures';
import { UserLocationStore } from './user-location.store';

describe('UserLocationStore', () => {
  function setup() {
    const getCurrentPosition = vi.fn<() => Promise<UserPosition>>();
    TestBed.configureTestingModule({
      providers: [{ provide: GeolocationService, useValue: { getCurrentPosition } }],
    });

    return { store: TestBed.inject(UserLocationStore), getCurrentPosition };
  }

  it('starts without a position, a request or an error', () => {
    const { store } = setup();

    expect(store.position()).toBeUndefined();
    expect(store.locating()).toBe(false);
    expect(store.error()).toBeUndefined();
  });

  it('is locating while the device looks for the position', () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition.mockReturnValue(new Promise(() => undefined));

    void store.locate();

    expect(store.locating()).toBe(true);
  });

  it('keeps the position once the device finds it', async () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition.mockResolvedValue(userPosition());

    await store.locate();

    expect(store.locating()).toBe(false);
    expect(store.position()).toEqual(userPosition());
  });

  it('asks the device only once while a request is running', async () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition.mockReturnValue(new Promise(() => undefined));

    void store.locate();
    await store.locate();

    expect(getCurrentPosition).toHaveBeenCalledOnce();
  });

  it('keeps the kind of error when the request fails', async () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition.mockRejectedValue(new LocationError('denied'));

    await store.locate();

    expect(store.error()).toBe('denied');
    expect(store.locating()).toBe(false);
    expect(store.position()).toBeUndefined();
  });

  it('treats an unexpected failure as an unavailable position', async () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition.mockRejectedValue(new Error('boom'));

    await store.locate();

    expect(store.error()).toBe('unavailable');
  });

  it('keeps the last position when a later request fails', async () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition
      .mockResolvedValueOnce(userPosition())
      .mockRejectedValueOnce(new LocationError('timeout'));

    await store.locate();
    await store.locate();

    expect(store.position()).toEqual(userPosition());
    expect(store.error()).toBe('timeout');
  });

  it('keeps the last error while it locates again', async () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition
      .mockRejectedValueOnce(new LocationError('denied'))
      .mockReturnValueOnce(new Promise(() => undefined));
    await store.locate();

    void store.locate();

    expect(store.error()).toBe('denied');
  });

  it('clears the error when the next request succeeds', async () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition
      .mockRejectedValueOnce(new LocationError('timeout'))
      .mockResolvedValueOnce(userPosition({ accuracy: 10 }));

    await store.locate();
    await store.locate();

    expect(store.error()).toBeUndefined();
    expect(store.position()?.accuracy).toBe(10);
  });

  it('forgets the error once the user dismisses it', async () => {
    const { store, getCurrentPosition } = setup();
    getCurrentPosition.mockRejectedValue(new LocationError('timeout'));
    await store.locate();

    store.dismissError();

    expect(store.error()).toBeUndefined();
  });
});

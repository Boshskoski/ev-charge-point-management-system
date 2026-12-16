import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { LOCATION_ERROR_MESSAGES } from '@features/location/constants/location-error-messages.const';
import { UserLocationStore } from '@features/location/store/user-location.store';
import { LocationErrorKind } from '@features/location/types/location-error-kind.type';
import { nextEvent } from '@shared/testing/ionic.fixtures';
import { LocationErrorToast } from './location-error-toast';

describe('LocationErrorToast', () => {
  async function setup() {
    const error = signal<LocationErrorKind | undefined>(undefined);
    const locationStore = { error, dismissError: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ animated: false }),
        { provide: UserLocationStore, useValue: locationStore },
      ],
    });
    const fixture = TestBed.createComponent(LocationErrorToast);
    await fixture.whenStable();

    const toast = (fixture.nativeElement as HTMLElement).querySelector('ion-toast')!;
    onTestFinished(() => toast.remove());

    async function locationFails(kind: LocationErrorKind): Promise<void> {
      const presented = nextEvent(toast, 'didPresent');
      error.set(kind);
      await presented;
    }

    return { toast, locationFails, locationStore };
  }

  it('stays closed while there is no error', async () => {
    const { toast } = await setup();

    expect(toast.isOpen).toBe(false);
  });

  it('opens with the message of the error', async () => {
    const { toast, locationFails } = await setup();

    await locationFails('timeout');

    expect(toast.isOpen).toBe(true);
    expect(toast.message).toBe(LOCATION_ERROR_MESSAGES.timeout);
  });

  it('explains how to allow a blocked location', async () => {
    const { toast, locationFails } = await setup();

    await locationFails('denied');

    expect(toast.message).toContain('browser settings');
  });

  it('forgets the error once the toast is dismissed', async () => {
    const { toast, locationFails, locationStore } = await setup();
    await locationFails('timeout');

    await toast.dismiss();

    expect(locationStore.dismissError).toHaveBeenCalledOnce();
  });
});

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { UserPosition } from '@features/location/models/ui/user-position.ui';
import { UserLocationStore } from '@features/location/store/user-location.store';
import { userPosition } from '@features/location/testing/location.fixtures';
import { ariaOf } from '@shared/testing/ionic.fixtures';
import { LocateButton } from './locate-button';

describe('LocateButton', () => {
  async function setup({ position = undefined as UserPosition | undefined, locating = false } = {}) {
    const locationStore = {
      position: signal(position),
      locating: signal(locating),
      locate: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [provideIonicAngular({}), { provide: UserLocationStore, useValue: locationStore }],
    });
    const fixture = TestBed.createComponent(LocateButton);
    await fixture.whenStable();

    const button = () => (fixture.nativeElement as HTMLElement).querySelector('ion-fab-button')!;
    const showsSpinner = () => button().querySelector('ion-spinner') !== null;
    const showsIcon = () => button().querySelector('ion-icon') !== null;

    return { button, showsSpinner, showsIcon, locationStore };
  }

  it('is named for screen readers', async () => {
    const { button } = await setup();

    expect(ariaOf(button(), 'aria-label')).toBe('Show my location');
  });

  it('asks for the location when pressed', async () => {
    const { button, locationStore } = await setup();

    button().click();

    expect(locationStore.locate).toHaveBeenCalledOnce();
  });

  it('shows the locate icon while idle', async () => {
    const { showsIcon, showsSpinner } = await setup();

    expect(showsIcon()).toBe(true);
    expect(showsSpinner()).toBe(false);
  });

  it('shows a spinner instead of the icon while locating', async () => {
    const { showsIcon, showsSpinner } = await setup({ locating: true });

    expect(showsSpinner()).toBe(true);
    expect(showsIcon()).toBe(false);
  });

  it('is disabled and busy while locating', async () => {
    const { button } = await setup({ locating: true });

    expect(button().disabled).toBe(true);
    expect(ariaOf(button(), 'aria-busy')).toBe('true');
  });

  it('is light until the location is known', async () => {
    const { button } = await setup();

    expect(button().color).toBe('light');
  });

  it('turns primary once the location is known', async () => {
    const { button } = await setup({ position: userPosition() });

    expect(button().color).toBe('primary');
  });
});

import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { of } from 'rxjs';
import { StationsApiService } from '@core/services/stations-api.service';
import { station } from '@core/testing/station.fixtures';
import { FAVORITES_TRIGGER_ID } from '@features/favorites/constants/favorites-trigger-id.const';
import { FavoritesStore } from '@features/favorites/store/favorites.store';
import { nextEvent } from '@shared/testing/ionic.fixtures';
import { FavoritesDesktop } from './favorites-desktop';

describe('FavoritesDesktop', () => {
  const oslo = station({ id: 1, name: 'Oslo City' });

  async function setup() {
    onTestFinished(() => localStorage.removeItem('stations.favorites.v2'));
    const favoritesButton = Object.assign(document.createElement('button'), {
      id: FAVORITES_TRIGGER_ID,
    });
    document.body.append(favoritesButton);
    onTestFinished(() => favoritesButton.remove());

    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ animated: false }),
        { provide: StationsApiService, useValue: { getStations: () => of([oslo]) } },
      ],
    });
    TestBed.inject(FavoritesStore).toggleStation(oslo.chargingStationId);
    const fixture = TestBed.createComponent(FavoritesDesktop);
    const stationSelected = vi.fn();
    fixture.componentInstance.stationSelected.subscribe(stationSelected);
    await fixture.whenStable();

    const popover = (fixture.nativeElement as HTMLElement).querySelector('ion-popover')!;
    onTestFinished(() => popover.remove());
    const presented = nextEvent(popover, 'didPresent');
    fixture.componentRef.setInput('open', true);
    await presented;

    const isOpen = () => fixture.componentInstance.open();
    const list = () => popover.querySelector('app-favorites-content')?.textContent;
    const pickStation = () => popover.querySelector<HTMLElement>('ion-item')!.click();

    async function closeBy(action: () => void): Promise<void> {
      const dismissed = nextEvent(popover, 'didDismiss');
      action();
      await dismissed;
      await fixture.whenStable();
    }

    return { popover, isOpen, list, pickStation, closeBy, stationSelected };
  }

  it('opens under the favorites button', async () => {
    const { popover } = await setup();

    expect(popover.trigger).toBe(FAVORITES_TRIGGER_ID);
    expect(popover.side).toBe('bottom');
    expect(popover.alignment).toBe('end');
  });

  it('keeps the map visible and usable behind it', async () => {
    const { popover } = await setup();

    expect(popover.showBackdrop).toBe(false);
    expect(popover.focusTrap).toBe(false);
  });

  it('lists the favorites', async () => {
    const { list } = await setup();

    expect(list()).toContain('Oslo City');
  });

  it('passes on the station that is picked', async () => {
    const { pickStation, stationSelected } = await setup();

    pickStation();

    expect(stationSelected).toHaveBeenCalledExactlyOnceWith(oslo);
  });

  it('closes with its close button', async () => {
    const { popover, isOpen, closeBy } = await setup();

    await closeBy(() => popover.querySelector<HTMLElement>('.favorites-close')!.click());

    expect(isOpen()).toBe(false);
  });

  it('closes when the window is resized', async () => {
    const { isOpen, closeBy } = await setup();

    await closeBy(() => window.dispatchEvent(new Event('resize')));

    expect(isOpen()).toBe(false);
  });
});

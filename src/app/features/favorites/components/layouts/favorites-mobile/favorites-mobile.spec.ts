import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { of } from 'rxjs';
import { StationsApiService } from '@core/services/stations-api.service';
import { station } from '@core/testing/station.fixtures';
import { FavoritesStore } from '@features/favorites/store/favorites.store';
import { nextEvent } from '@shared/testing/ionic.fixtures';
import { FavoritesMobile } from './favorites-mobile';

describe('FavoritesMobile', () => {
  const oslo = station({ id: 1, name: 'Oslo City' });

  async function setup() {
    onTestFinished(() => localStorage.removeItem('stations.favorites.v2'));
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ animated: false }),
        { provide: StationsApiService, useValue: { getStations: () => of([oslo]) } },
      ],
    });
    TestBed.inject(FavoritesStore).toggleStation(oslo.chargingStationId);
    const fixture = TestBed.createComponent(FavoritesMobile);
    const stationSelected = vi.fn();
    fixture.componentInstance.stationSelected.subscribe(stationSelected);
    await fixture.whenStable();

    const sheet = (fixture.nativeElement as HTMLElement).querySelector('ion-modal')!;
    onTestFinished(() => sheet.remove());
    const presented = nextEvent(sheet, 'didPresent');
    fixture.componentRef.setInput('open', true);
    await presented;

    const isOpen = () => fixture.componentInstance.open();
    const list = () =>
      sheet.querySelector('.auto-height-sheet__body app-favorites-content')?.textContent;
    const pickStation = () => sheet.querySelector<HTMLElement>('ion-item')!.click();

    async function pressDone(): Promise<void> {
      const dismissed = nextEvent(sheet, 'didDismiss');
      sheet.querySelector<HTMLElement>('.favorites-close')!.click();
      await dismissed;
      await fixture.whenStable();
    }

    return { sheet, isOpen, list, pickStation, pressDone, stationSelected };
  }

  it('opens as a sheet that is as tall as its content', async () => {
    const { sheet } = await setup();

    expect(sheet.breakpoints).toEqual([0, 1]);
    expect(sheet.initialBreakpoint).toBe(1);
  });

  it('lists the favorites in a scrollable body', async () => {
    const { list } = await setup();

    expect(list()).toContain('Oslo City');
  });

  it('passes on the station that is picked', async () => {
    const { pickStation, stationSelected } = await setup();

    pickStation();

    expect(stationSelected).toHaveBeenCalledExactlyOnceWith(oslo);
  });

  it('closes with the Done button', async () => {
    const { isOpen, pressDone } = await setup();

    await pressDone();

    expect(isOpen()).toBe(false);
  });
});

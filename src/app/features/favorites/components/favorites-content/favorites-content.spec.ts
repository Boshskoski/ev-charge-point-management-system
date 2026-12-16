import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { NEVER, Observable, of, throwError } from 'rxjs';
import { Station } from '@core/models/ui/station/station.ui';
import { StationsApiService } from '@core/services/stations-api.service';
import { stations } from '@core/testing/station.fixtures';
import { FavoriteConnector } from '@features/favorites/models/ui/favorite-connector.ui';
import { FavoritesStore } from '@features/favorites/store/favorites.store';
import { FavoritesContent } from './favorites-content';

describe('FavoritesContent', () => {
  const [oslo, bergen] = stations(
    { id: 1, name: 'Oslo City', town: 'Oslo', availableBoxes: 3, totalBoxes: 4 },
    {
      id: 2,
      name: 'Bergen Sentrum',
      town: 'Bergen',
      availableBoxes: 1,
      totalBoxes: 2,
    },
  );
  const aura: FavoriteConnector = { id: 5, name: 'Aura 1' };

  interface Options {
    favoriteStationIds?: number[];
    favoriteConnectors?: [number, FavoriteConnector][];
    getStations?: () => Observable<readonly Station[]>;
  }

  function setup({
    favoriteStationIds = [],
    favoriteConnectors = [],
    getStations = () => of([oslo, bergen]),
  }: Options = {}) {
    const saved = [
      ...favoriteStationIds.map((stationId) => ({ stationId, connectors: [] })),
      ...favoriteConnectors.map(([stationId, connector]) => ({
        stationId,
        connectors: [connector],
      })),
    ];
    onTestFinished(() => localStorage.removeItem('stations.favorites.v2'));
    localStorage.setItem('stations.favorites.v2', JSON.stringify({ stations: saved }));
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({}),
        { provide: StationsApiService, useValue: { getStations } },
      ],
    });
    const favoritesStore = TestBed.inject(FavoritesStore);

    const fixture = TestBed.createComponent(FavoritesContent);
    const stationSelected = vi.fn();
    fixture.componentInstance.stationSelected.subscribe(stationSelected);
    TestBed.tick();

    const element = fixture.nativeElement as HTMLElement;
    const text = () => element.textContent?.replace(/\s+/g, ' ');
    const rows = () => Array.from(element.querySelectorAll<HTMLIonItemElement>('ion-item'));
    const titles = () =>
      rows().map((row) => row.querySelector('.favorite-row__title')?.textContent?.trim());
    const details = (index: number) =>
      rows()[index].querySelector('.favorite-row__meta')?.textContent?.replace(/\s+/g, ' ').trim();
    const isConnectorRow = (index: number) =>
      rows()[index].classList.contains('favorite-row--connector');
    const status = () => element.querySelector('[role="status"]')?.textContent;
    const alert = () => element.querySelector('[role="alert"]');

    async function removeRow(index: number): Promise<void> {
      rows()[index].querySelector<HTMLIonButtonElement>('ion-button')!.click();
      await fixture.whenStable();
    }

    return {
      favoritesStore,
      stationSelected,
      text,
      rows,
      titles,
      details,
      isConnectorRow,
      status,
      alert,
      removeRow,
    };
  }

  describe('list', () => {
    it('explains how to add favorites when there are none', () => {
      const { text, rows } = setup();

      expect(text()).toContain('No favorites yet.');
      expect(rows()).toHaveLength(0);
    });

    it('lists the favorite stations in the order they were added, each connector under its station', () => {
      const { titles } = setup({ favoriteStationIds: [2], favoriteConnectors: [[1, aura]] });

      expect(titles()).toEqual(['Bergen Sentrum', 'Oslo City', 'Aura 1']);
    });

    it('indents the connector rows', () => {
      const { isConnectorRow } = setup({ favoriteConnectors: [[1, aura]] });

      expect(isConnectorRow(0)).toBe(false);
      expect(isConnectorRow(1)).toBe(true);
    });

    it('shows the town and the free chargers under a station', () => {
      const { details } = setup({ favoriteStationIds: [2] });

      expect(details(0)).toBe('Bergen · 1 of 2 available');
    });

    it('shows the station name under a connector', () => {
      const { details } = setup({ favoriteConnectors: [[1, aura]] });

      expect(details(1)).toBe('Oslo City');
    });
  });

  describe('picking', () => {
    it('passes on the station that is picked', () => {
      const { rows, stationSelected } = setup({ favoriteStationIds: [2] });

      rows()[0].click();

      expect(stationSelected).toHaveBeenCalledExactlyOnceWith(bergen);
    });

    it('passes on the station of a connector that is picked', () => {
      const { rows, stationSelected } = setup({ favoriteConnectors: [[1, aura]] });

      rows()[1].click();

      expect(stationSelected).toHaveBeenCalledExactlyOnceWith(oslo);
    });
  });

  describe('removing', () => {
    it('removes a station together with its connectors, without picking it', async () => {
      const { favoritesStore, stationSelected, text, removeRow } = setup({
        favoriteConnectors: [[1, aura]],
      });

      await removeRow(0);

      expect(favoritesStore.favorites()).toEqual({ stations: [] });
      expect(stationSelected).not.toHaveBeenCalled();
      expect(text()).toContain('No favorites yet.');
    });

    it('removes a connector and keeps its station', async () => {
      const { favoritesStore, titles, removeRow } = setup({
        favoriteConnectors: [[1, aura]],
      });

      await removeRow(1);

      expect(favoritesStore.favorites()).toEqual({ stations: [{ stationId: 1, connectors: [] }] });
      expect(titles()).toEqual(['Oslo City']);
    });
  });

  describe('a favorite whose station is no longer in the list', () => {
    it('says that the station is no longer available', () => {
      const { titles, details } = setup({ favoriteConnectors: [[99, aura]] });

      expect(titles()[0]).toBe('Station 99');
      expect(details(0)).toBe('No longer available');
    });

    it('cannot be picked', () => {
      const { rows, stationSelected } = setup({ favoriteConnectors: [[99, aura]] });

      rows()[1].click();

      expect(rows()[1].button).toBe(false);
      expect(stationSelected).not.toHaveBeenCalled();
    });

    it('can still be removed', async () => {
      const { favoritesStore, removeRow } = setup({ favoriteConnectors: [[99, aura]] });

      await removeRow(0);

      expect(favoritesStore.favorites()).toEqual({ stations: [] });
    });
  });

  describe('while the stations are not loaded', () => {
    it('shows a loading note while the stations load', () => {
      const { status, rows } = setup({ favoriteStationIds: [1], getStations: () => NEVER });

      expect(status()).toContain('Loading stations');
      expect(rows()).toHaveLength(0);
    });

    it('shows an error with Retry when the stations fail to load', () => {
      const { alert } = setup({
        favoriteStationIds: [1],
        getStations: () => throwError(() => new Error('boom')),
      });

      expect(alert()?.textContent).toContain('Could not load stations.');
      expect(alert()?.querySelector('ion-button')?.textContent).toContain('Retry');
    });
  });
});

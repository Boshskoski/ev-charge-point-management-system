import { Location } from '@angular/common';
import { provideLocationMocks, SpyLocation } from '@angular/common/testing';
import { ApplicationRef, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { filter, firstValueFrom, Observable, of, throwError } from 'rxjs';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { Station } from '@core/models/ui/station/station.ui';
import { StationsApiService } from '@core/services/stations-api.service';
import { StationsStore } from '@core/store/stations.store';
import { stations } from '@core/testing/station.fixtures';
import { DemoModeService } from '@features/demo/services/demo-mode.service';
import { StationDetailsApiService } from '@features/details/services/station-details-api.service';
import { StationDetailsStore } from '@features/details/store/station-details.store';
import { stationDetails } from '@features/details/testing/station-details.fixtures';
import { FavoritesStore } from '@features/favorites/store/favorites.store';
import { EMPTY_STATION_FILTERS } from '@features/filters/constants/empty-station-filters.const';
import { AvailabilityFilter } from '@features/filters/enums/availability-filter.enum';
import { OpeningFilter } from '@features/filters/enums/opening-filter.enum';
import { FiltersStore } from '@features/filters/store/filters.store';
import { GeocodingApiService } from '@features/search/services/geocoding-api.service';
import { AddressSearchStore } from '@features/search/store/address-search.store';
import { geocodedPlace } from '@features/search/testing/search.fixtures';
import { MapPageStore } from '@pages/map/store/map-page.store';
import { MapUrlReaderService } from './map-url-reader.service';
import { MapUrlSyncService } from './map-url-sync.service';
import { MapUrlWriterService } from './map-url-writer.service';

describe('MapUrlSyncService', () => {
  const filtersKey = 'stations.filters.v1';
  const favoritesKey = 'stations.favorites.v2';
  const openStations = { ...EMPTY_STATION_FILTERS, opening: [OpeningFilter.Open] };
  const [oslo, bergen] = stations(
    { id: 1, latitude: 59.91, longitude: 10.75 },
    { id: 2, latitude: 60.39, longitude: 5.32 },
  );

  interface Options {
    savedFilters?: object;
    savedFavorites?: object;
    getStations?: () => Observable<readonly Station[]>;
    providers?: readonly Provider[];
  }

  async function setup(
    url: string,
    {
      savedFilters,
      savedFavorites,
      getStations = () => of([oslo, bergen]),
      providers = [],
    }: Options = {},
  ) {
    onTestFinished(() => {
      localStorage.removeItem(filtersKey);
      localStorage.removeItem(favoritesKey);
    });
    if (savedFilters) localStorage.setItem(filtersKey, JSON.stringify(savedFilters));
    if (savedFavorites) localStorage.setItem(favoritesKey, JSON.stringify(savedFavorites));

    const geocoder = { search: vi.fn<GeocodingApiService['search']>(() => of([geocodedPlace()])) };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '', children: [] }]),
        provideLocationMocks(),
        MapUrlSyncService,
        MapUrlReaderService,
        MapUrlWriterService,
        { provide: StationsApiService, useValue: { getStations } },
        {
          provide: StationDetailsApiService,
          useValue: { getStationDetails: () => of(stationDetails()) },
        },
        { provide: GeocodingApiService, useValue: geocoder },
        ...providers,
      ],
    });
    const location = TestBed.inject(Location) as SpyLocation;
    const settled = () => TestBed.inject(ApplicationRef).whenStable();

    location.setInitialPath(url);
    TestBed.inject(Router).initialNavigation();
    await settled();
    TestBed.inject(MapUrlSyncService).init();
    await settled();

    async function back(): Promise<void> {
      const navigated = firstValueFrom(
        TestBed.inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)),
      );
      location.back();
      await navigated;
      await settled();
    }

    return {
      location,
      geocoder,
      settled,
      back,
      lastUrlChange: () => location.urlChanges.at(-1),
      savedFiltersNow: () => JSON.parse(localStorage.getItem(filtersKey)!),
      queryParam: (name: string) =>
        TestBed.inject(Router).parseUrl(location.path()).queryParamMap.get(name),
      stationsStore: TestBed.inject(StationsStore),
      detailsStore: TestBed.inject(StationDetailsStore),
      filtersStore: TestBed.inject(FiltersStore),
      favoritesStore: TestBed.inject(FavoritesStore),
      mapPageStore: TestBed.inject(MapPageStore),
      searchStore: TestBed.inject(AddressSearchStore),
    };
  }

  describe('opening a link', () => {
    it('selects the station of the link', async () => {
      const { detailsStore } = await setup('/?station=2');

      expect(detailsStore.selectedStationId()).toBe(2);
    });

    it('focuses the map on the station of the link, without changing the URL', async () => {
      const { mapPageStore, location } = await setup('/?station=2');

      expect(mapPageStore.focus()).toEqual({ latitude: 60.39, longitude: 5.32 });
      expect(location.path()).toBe('/?station=2');
      expect(location.urlChanges).toEqual([]);
    });

    it('drops a station that is not in the list, and fixes the URL in place', async () => {
      const { detailsStore, mapPageStore, lastUrlChange } = await setup('/?station=999');

      expect(detailsStore.selectedStationId()).toBeUndefined();
      expect(mapPageStore.focus()).toBeUndefined();
      expect(lastUrlChange()).toBe('replace: /');
    });

    it('shows the valid filters of the link and drops the rest from the URL', async () => {
      const { filtersStore, lastUrlChange } = await setup('/?status=available,bogus&type=4,99');

      expect(filtersStore.filters()).toEqual({
        availability: [AvailabilityFilter.Available],
        opening: [],
        connectorTypes: [CPConnectorTypeID.Type2],
      });
      expect(lastUrlChange()).toBe('replace: /?status=available&type=4');
    });

    it('does not save the filters of a link over the saved filters', async () => {
      const { savedFiltersNow } = await setup('/?status=available', {
        savedFilters: { connectorTypes: [6] },
      });

      expect(savedFiltersNow()).toEqual({ connectorTypes: [6] });
    });

    it('saves the filters once the user changes them after opening a link', async () => {
      const { filtersStore, settled, savedFiltersNow, lastUrlChange } = await setup('/?type=4');

      filtersStore.setFilter('opening', [OpeningFilter.Open]);
      await settled();

      expect(savedFiltersNow()).toEqual({
        availability: [],
        opening: [OpeningFilter.Open],
        connectorTypes: [CPConnectorTypeID.Type2],
      });
      expect(lastUrlChange()).toBe('replace: /?status=open&type=4');
    });

    it.each(['/', '/?station=2'])(
      'keeps the saved filters for %s, without adding them to the URL',
      async (url) => {
        const { filtersStore, location } = await setup(url, { savedFilters: openStations });

        expect(filtersStore.filters()).toEqual(openStations);
        expect(location.path()).toBe(url);
        expect(location.urlChanges).toEqual([]);
      },
    );

    it('keeps the saved filters when every filter of the link is invalid, and drops them from the URL', async () => {
      const { filtersStore, savedFiltersNow, lastUrlChange } = await setup('/?type=99', {
        savedFilters: openStations,
      });

      expect(filtersStore.filters()).toEqual(openStations);
      expect(savedFiltersNow()).toEqual(openStations);
      expect(lastUrlChange()).toBe('replace: /');
    });

    it('searches the text of the link', async () => {
      const { geocoder } = await setup('/?q=karl%20johan');

      expect(geocoder.search).toHaveBeenCalledExactlyOnceWith('karl johan');
    });

    it('picks the first place it finds, and writes its name into the URL in place', async () => {
      const { searchStore, queryParam, lastUrlChange } = await setup('/?q=karl%20johan');

      expect(searchStore.selectedPlace()).toEqual(geocodedPlace());
      expect(queryParam('q')).toBe(geocodedPlace().displayName);
      expect(lastUrlChange()).toMatch(/^replace: /);
    });

    it('ends on the station when the link has a station and a search, so the station stays in view', async () => {
      const { searchStore, mapPageStore } = await setup('/?station=1&q=bergen');

      expect(searchStore.selectedPlace()).toEqual(geocodedPlace());
      expect(mapPageStore.focus()).toEqual({ latitude: 59.91, longitude: 10.75 });
    });

    it('drops a favorites param from an old link and keeps the saved favorites', async () => {
      const { favoritesStore, lastUrlChange } = await setup(
        '/?station=1&favorites=%7B%22stations%22:%5B%5D%7D',
        { savedFavorites: { stations: [{ stationId: 2, connectors: [] }] } },
      );

      expect(favoritesStore.stationIds()).toEqual([2]);
      expect(lastUrlChange()).toBe('replace: /?station=1');
    });

    it('drops a view param from an old link without opening the favorites', async () => {
      const { detailsStore, mapPageStore, lastUrlChange } = await setup(
        '/?station=1&view=favorites',
      );

      expect(detailsStore.selectedStationId()).toBe(1);
      expect(mapPageStore.isPanelOpen('favorites')).toBe(false);
      expect(lastUrlChange()).toBe('replace: /?station=1');
    });
  });

  describe('a link whose stations are not loaded yet', () => {
    const failsFirst = () => {
      const getStations = vi.fn<() => Observable<readonly Station[]>>();
      getStations
        .mockReturnValueOnce(throwError(() => new Error('offline')))
        .mockReturnValue(of([oslo, bergen]));
      return getStations;
    };

    it('selects the station but does not focus the map before the stations are loaded', async () => {
      const { detailsStore, mapPageStore } = await setup('/?station=2', {
        getStations: failsFirst(),
      });

      expect(detailsStore.selectedStationId()).toBe(2);
      expect(mapPageStore.focus()).toBeUndefined();
    });

    it('focuses the station once the stations are loaded', async () => {
      const { stationsStore, mapPageStore, settled } = await setup('/?station=2', {
        getStations: failsFirst(),
      });

      stationsStore.reload();
      await settled();

      expect(mapPageStore.focus()).toEqual({ latitude: 60.39, longitude: 5.32 });
    });
  });

  describe('writing the URL', () => {
    it('adds a history entry when a station is selected', async () => {
      const { detailsStore, settled, lastUrlChange } = await setup('/');

      detailsStore.selectStation(1);
      await settled();

      expect(lastUrlChange()).toBe('/?station=1');
    });

    it('adds a history entry when the station is closed', async () => {
      const { detailsStore, settled, lastUrlChange } = await setup('/?station=1');

      detailsStore.clearSelection();
      await settled();

      expect(lastUrlChange()).toBe('/');
    });

    it('replaces the current entry when the filters change', async () => {
      const { filtersStore, settled, lastUrlChange } = await setup('/');

      filtersStore.setFilters(openStations);
      await settled();

      expect(lastUrlChange()).toBe('replace: /?status=open');
    });

    it('replaces the current entry when the search text changes', async () => {
      const { searchStore, settled, lastUrlChange } = await setup('/');

      searchStore.search('oslo');
      await settled();

      expect(lastUrlChange()).toBe('replace: /?q=oslo');
    });

    it('adds the saved filters to the URL once the user selects a station', async () => {
      const { detailsStore, settled, lastUrlChange } = await setup('/', {
        savedFilters: openStations,
      });

      detailsStore.selectStation(1);
      await settled();

      expect(lastUrlChange()).toBe('/?station=1&status=open');
    });

    it('does not touch the URL when the favorites list opens or closes', async () => {
      const { mapPageStore, settled, location } = await setup('/');

      mapPageStore.openPanel('favorites');
      await settled();
      mapPageStore.closePanel();
      await settled();

      expect(location.urlChanges).toEqual([]);
    });

    it('does not touch the URL when a favorite is added or removed', async () => {
      const { favoritesStore, settled, location } = await setup('/?station=1');

      favoritesStore.toggleStation(1);
      await settled();
      favoritesStore.toggleStation(2);
      await settled();

      expect(location.urlChanges).toEqual([]);
    });

    it('keeps the demo dataset size in every URL it writes', async () => {
      const demoMode = {
        provide: DemoModeService,
        useValue: { stationCount: 500, queryParams: { demo: 500 } },
      };
      const { detailsStore, filtersStore, settled, lastUrlChange } = await setup('/?demo=500', {
        providers: [demoMode],
      });

      detailsStore.selectStation(1);
      await settled();
      expect(lastUrlChange()).toBe('/?station=1&demo=500');

      filtersStore.setFilters(openStations);
      await settled();
      expect(lastUrlChange()).toBe('replace: /?station=1&status=open&demo=500');
    });
  });

  describe('going back and forward', () => {
    async function setupAndBrowse() {
      const app = await setup('/');
      app.detailsStore.selectStation(1);
      await app.settled();
      app.filtersStore.setFilters(openStations);
      await app.settled();
      app.detailsStore.selectStation(2);
      await app.settled();
      return app;
    }

    it('restores the station and the filters of the history entry', async () => {
      const { back, location, detailsStore, filtersStore } = await setupAndBrowse();

      await back();

      expect(location.path()).toBe('/?station=1&status=open');
      expect(detailsStore.selectedStationId()).toBe(1);
      expect(filtersStore.filters()).toEqual(openStations);
    });

    it('focuses the map on the restored station', async () => {
      const { back, mapPageStore } = await setupAndBrowse();

      await back();

      expect(mapPageStore.focus()).toEqual({ latitude: 59.91, longitude: 10.75 });
    });

    it('keeps the current filters for an entry that has none', async () => {
      const { back, location, detailsStore, filtersStore, savedFiltersNow } =
        await setupAndBrowse();

      await back();
      await back();

      expect(location.path()).toBe('/');
      expect(detailsStore.selectedStationId()).toBeUndefined();
      expect(filtersStore.filters()).toEqual(openStations);
      expect(savedFiltersNow()).toEqual(openStations);
    });

    it('does not add history entries while it restores one', async () => {
      const { back, location } = await setupAndBrowse();
      const entries = location.urlChanges.length;

      await back();

      expect(location.urlChanges).toHaveLength(entries);
    });

    it('searches the text of the history entry again', async () => {
      const { detailsStore, searchStore, geocoder, settled, back } =
        await setup('/?q=karl%20johan');
      detailsStore.selectStation(1);
      await settled();
      searchStore.clear();
      await settled();

      await back();

      expect(geocoder.search).toHaveBeenLastCalledWith(geocodedPlace().displayName);
      expect(searchStore.selectedPlace()).toEqual(geocodedPlace());
      expect(detailsStore.selectedStationId()).toBeUndefined();
    });

    it('keeps the favorites', async () => {
      const { detailsStore, favoritesStore, settled, back, location } = await setup('/');
      detailsStore.selectStation(1);
      await settled();
      favoritesStore.toggleStation(1);
      await settled();

      await back();

      expect(favoritesStore.stationIds()).toEqual([1]);
      expect(location.path()).toBe('/');
    });
  });
});

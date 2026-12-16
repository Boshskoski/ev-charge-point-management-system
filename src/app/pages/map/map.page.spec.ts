import { CUSTOM_ELEMENTS_SCHEMA, ResourceStatus, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IonContent, IonToolbar, provideIonicAngular } from '@ionic/angular';
import { Station } from '@core/models/ui/station/station.ui';
import { StationsStore } from '@core/store/stations.store';
import { station, stations } from '@core/testing/station.fixtures';
import { StationDetailsState } from '@features/details/models/ui/station-details-state.ui';
import { StationDetailsStore } from '@features/details/store/station-details.store';
import { FavoritesStore } from '@features/favorites/store/favorites.store';
import { EMPTY_STATION_FILTERS } from '@features/filters/constants/empty-station-filters.const';
import { AvailabilityFilter } from '@features/filters/enums/availability-filter.enum';
import { StationFilters } from '@features/filters/models/ui/station-filters.ui';
import { FiltersStore } from '@features/filters/store/filters.store';
import { UserPosition } from '@features/location/models/ui/user-position.ui';
import { UserLocationStore } from '@features/location/store/user-location.store';
import { userPosition } from '@features/location/testing/location.fixtures';
import { GeocodedPlace } from '@features/search/models/ui/geocoded-place.ui';
import { AddressSearchStore } from '@features/search/store/address-search.store';
import { geocodedPlace } from '@features/search/testing/search.fixtures';
import { MapUrlSyncService } from '@pages/map/services/map-url-sync.service';
import { PageHeader } from '@shared/components/page-header/page-header';
import { ViewportService } from '@shared/services/viewport.service';
import { MapPage } from './map.page';

describe('MapPage', () => {
  const [withFreeChargers, withoutFreeChargers] = stations(
    { id: 1, availableBoxes: 4 },
    { id: 2, availableBoxes: 0 },
  );
  const onlyFree: StationFilters = {
    ...EMPTY_STATION_FILTERS,
    availability: [AvailabilityFilter.Available],
  };
  const onlyFull: StationFilters = {
    ...EMPTY_STATION_FILTERS,
    availability: [AvailabilityFilter.Unavailable],
  };

  async function setup({ desktop = true } = {}) {
    onTestFinished(() => localStorage.removeItem('stations.favorites.v2'));
    const isMobileScreen = signal(!desktop);
    const stationsStore = {
      status: signal<ResourceStatus>('loading'),
      stations: signal<readonly Station[]>([]),
      reload: vi.fn(),
      findStation(id: number | undefined) {
        return this.stations().find((candidate) => candidate.chargingStationId === id);
      },
    };
    const filtersStore = {
      filters: signal(EMPTY_STATION_FILTERS),
      activeFilterCount: signal(0),
      clearFilters: vi.fn(),
    };
    const detailsStore = {
      status: signal<ResourceStatus>('idle'),
      selectedStationId: signal<number | undefined>(undefined),
      presented: signal<StationDetailsState | undefined>(undefined),
      selectStation: vi.fn(),
      clearSelection: vi.fn(),
    };
    const searchStore = {
      selectedPlace: signal<GeocodedPlace | undefined>(undefined),
      panelOpen: signal(false),
      closePanel: vi.fn(),
    };
    const locationStore = {
      position: signal<UserPosition | undefined>(undefined),
      error: signal(undefined),
    };
    const urlSync = { init: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({}),
        {
          provide: ViewportService,
          useValue: { isMobileScreen, isDesktopScreen: signal(true), height: signal(800) },
        },
        { provide: StationsStore, useValue: stationsStore },
        { provide: FiltersStore, useValue: filtersStore },
        { provide: StationDetailsStore, useValue: detailsStore },
        { provide: AddressSearchStore, useValue: searchStore },
        { provide: UserLocationStore, useValue: locationStore },
      ],
    });
    TestBed.overrideComponent(MapPage, {
      set: {
        imports: [PageHeader, IonToolbar, IonContent],
        schemas: [CUSTOM_ELEMENTS_SCHEMA],
        providers: [{ provide: MapUrlSyncService, useValue: urlSync }],
      },
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(MapPage);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const child = (selector: string) => fixture.debugElement.query(By.css(selector));
    const inputOf = <T>(selector: string, input: string) =>
      (element.querySelector(selector) as unknown as Record<string, T>)[input];
    const mapInput = <T>(input: string) => inputOf<T>('app-station-map', input);
    const isExpanded = (label: 'Filters' | 'Favorites') =>
      inputOf<boolean>(`app-toolbar-panel-button[label="${label}"]`, 'expanded');
    const toolbars = () => Array.from(element.querySelectorAll('ion-header ion-toolbar'));

    async function changed(): Promise<void> {
      await fixture.whenStable();
    }

    const rendered = (selector: string) =>
      vi.waitFor(() => expect(element.querySelector(selector)).not.toBeNull());

    async function emit(selector: string, event: string, value?: unknown): Promise<void> {
      child(selector).triggerEventHandler(event, value);
      await changed();
    }

    const panels = {
      Filters: 'app-filters-desktop, app-filters-mobile',
      Favorites: 'app-favorites-desktop, app-favorites-mobile',
    };

    async function press(label: 'Filters' | 'Favorites'): Promise<void> {
      await emit(`app-toolbar-panel-button[label="${label}"]`, 'pressed');
      if (isExpanded(label)) {
        await rendered(panels[label]);
      }
    }

    async function loadStations(loaded: readonly Station[], filters = EMPTY_STATION_FILTERS): Promise<void> {
      stationsStore.stations.set(loaded);
      stationsStore.status.set('resolved');
      filtersStore.filters.set(filters);
      await changed();
    }

    async function presentStation(id: number, status: ResourceStatus = 'resolved'): Promise<void> {
      detailsStore.selectedStationId.set(id);
      detailsStore.presented.set({ stationId: id, details: undefined, status });
      await changed();
      await rendered('app-station-details-desktop, app-station-details-mobile');
    }

    return {
      element,
      isMobileScreen,
      child,
      inputOf,
      mapInput,
      isExpanded,
      toolbars,
      changed,
      emit,
      press,
      loadStations,
      presentStation,
      stationsStore,
      filtersStore,
      detailsStore,
      searchStore,
      locationStore,
      urlSync,
    };
  }

  it('starts syncing its state with the URL', async () => {
    const { urlSync } = await setup();

    expect(urlSync.init).toHaveBeenCalledOnce();
  });

  describe('header', () => {
    it('shows the app name as the title', async () => {
      const { element } = await setup();

      expect(element.querySelector('ion-header ion-title')?.textContent?.trim()).toBe(
        'EV Charging Stations',
      );
    });

    it('puts the address search in the row of the title on desktop', async () => {
      const { toolbars } = await setup({ desktop: true });

      expect(toolbars()).toHaveLength(1);
      expect(
        toolbars()[0].querySelector('.page-header__content app-address-search'),
      ).not.toBeNull();
    });

    it('gives the address search a row of its own on mobile', async () => {
      const { toolbars } = await setup({ desktop: false });

      expect(toolbars()).toHaveLength(2);
      expect(toolbars()[0].querySelector('app-address-search')).toBeNull();
      expect(toolbars()[1].querySelector('app-address-search')).not.toBeNull();
    });

    it('puts the Favorites and Filters buttons before the theme button', async () => {
      const { element } = await setup();

      const buttons = Array.from(
        element.querySelector('ion-buttons')!.children,
        (button) => button.getAttribute('label') ?? button.classList[0],
      );

      expect(buttons).toEqual(['Favorites', 'Filters', 'page-header__theme']);
    });
  });

  describe('map', () => {
    it('shows all stations while no filter is selected', async () => {
      const { loadStations, mapInput } = await setup();

      await loadStations([withFreeChargers, withoutFreeChargers]);

      expect(mapInput('stations')).toEqual([withFreeChargers, withoutFreeChargers]);
    });

    it('shows only the stations that match the filters', async () => {
      const { loadStations, mapInput } = await setup();

      await loadStations([withFreeChargers, withoutFreeChargers], onlyFull);

      expect(mapInput('stations')).toEqual([withoutFreeChargers]);
    });

    it('keeps the very same list when a filter change matches the same stations, so the map does not redraw', async () => {
      const { loadStations, filtersStore, changed, mapInput } = await setup();
      await loadStations([withFreeChargers], onlyFree);
      const before = mapInput('stations');

      filtersStore.filters.set({
        ...EMPTY_STATION_FILTERS,
        availability: [AvailabilityFilter.Available, AvailabilityFilter.Unavailable],
      });
      await changed();

      expect(mapInput('stations')).toBe(before);
    });

    it('marks the searched address', async () => {
      const { searchStore, changed, mapInput } = await setup();
      const place = geocodedPlace();

      searchStore.selectedPlace.set(place);
      await changed();

      expect(mapInput('searchPlace')).toBe(place);
    });

    it('marks the user position', async () => {
      const { locationStore, changed, mapInput } = await setup();
      const position = userPosition();

      locationStore.position.set(position);
      await changed();

      expect(mapInput('userPosition')).toBe(position);
    });

    it.each([
      ['the side panel on desktop', true, { left: 432, bottom: 0 }],
      ['the sheet on mobile', false, { left: 0, bottom: 320 }],
    ])('tells the map how much of it %s covers', async (_, desktop, insets) => {
      const { mapInput } = await setup({ desktop });

      expect(mapInput('overlayInsets')).toEqual(insets);
    });

    it('shows the locate button over the map', async () => {
      const { element } = await setup();

      expect(element.querySelector('app-locate-button')).not.toBeNull();
    });
  });

  describe('station details', () => {
    it('selects the station clicked on the map', async () => {
      const { emit, detailsStore } = await setup();

      await emit('app-station-map', 'stationSelected', 34684);

      expect(detailsStore.selectStation).toHaveBeenCalledExactlyOnceWith(34684);
    });

    it('closes the address results when a station is clicked', async () => {
      const { emit, searchStore } = await setup();

      await emit('app-station-map', 'stationSelected', 34684);

      expect(searchStore.closePanel).toHaveBeenCalled();
    });

    it('shows the station from the list with the state of its details in the side panel', async () => {
      const { loadStations, presentStation, inputOf } = await setup({ desktop: true });
      await loadStations([withFreeChargers]);

      await presentStation(1, 'error');

      expect(inputOf('app-station-details-desktop', 'view')).toEqual({
        station: withFreeChargers,
        details: undefined,
        status: 'error',
        origin: undefined,
      });
    });

    it('passes the user position to the details, to show how far away the station is', async () => {
      const { loadStations, presentStation, locationStore, changed, inputOf } = await setup();
      await loadStations([withFreeChargers]);
      await presentStation(1);
      const position = userPosition();

      locationStore.position.set(position);
      await changed();

      expect(inputOf<{ origin: unknown }>('app-station-details-desktop', 'view').origin).toBe(
        position,
      );
    });

    it('shows no station while the presented one is not in the loaded list', async () => {
      const { loadStations, presentStation, inputOf } = await setup();
      await loadStations([withFreeChargers]);

      await presentStation(999);

      expect(inputOf('app-station-details-desktop', 'view')).toBeUndefined();
    });

    it('shows the details in a sheet on mobile', async () => {
      const { presentStation, element } = await setup({ desktop: false });

      await presentStation(1);

      expect(element.querySelector('app-station-details-mobile')).not.toBeNull();
      expect(element.querySelector('app-station-details-desktop')).toBeNull();
    });

    it('saves the favorites toggled in the details and passes them back', async () => {
      const { presentStation, emit, inputOf } = await setup();
      await presentStation(1);

      await emit('app-station-details-desktop', 'stationFavoriteToggled', 1);
      await emit('app-station-details-desktop', 'chargePointFavoriteToggled', {
        chargingStationId: 1,
        chargePointId: 7,
        name: 'Left',
      });

      expect(TestBed.inject(FavoritesStore).favorites()).toEqual({
        stations: [{ stationId: 1, connectors: [{ id: 7, name: 'Left' }] }],
      });
      expect(inputOf('app-station-details-desktop', 'favoriteStationIdSet')).toEqual(new Set([1]));
      expect(inputOf('app-station-details-desktop', 'favoriteChargePoints')).toEqual([
        { chargingStationId: 1, chargePointId: 7, name: 'Left' },
      ]);
    });
  });

  describe('panels', () => {
    it('opens the filters with the Filters button', async () => {
      const { press, isExpanded } = await setup();

      await press('Filters');

      expect(isExpanded('Filters')).toBe(true);
    });

    it('closes the filters with a second press', async () => {
      const { press, isExpanded } = await setup();

      await press('Filters');
      await press('Filters');

      expect(isExpanded('Filters')).toBe(false);
    });

    it('opens and closes the favorites with the Favorites button', async () => {
      const { press, isExpanded } = await setup();

      await press('Favorites');
      expect(isExpanded('Favorites')).toBe(true);

      await press('Favorites');
      expect(isExpanded('Favorites')).toBe(false);
    });

    it('closes the station details and the address results when a panel opens', async () => {
      const { press, detailsStore, searchStore } = await setup();

      await press('Filters');

      expect(detailsStore.clearSelection).toHaveBeenCalledOnce();
      expect(searchStore.closePanel).toHaveBeenCalledOnce();
    });

    it('does not clear the selection again when a panel closes', async () => {
      const { press, detailsStore } = await setup();

      await press('Filters');
      await press('Filters');

      expect(detailsStore.clearSelection).toHaveBeenCalledOnce();
    });

    it('shows one panel at a time', async () => {
      const { press, isExpanded } = await setup();

      await press('Favorites');
      await press('Filters');

      expect(isExpanded('Filters')).toBe(true);
      expect(isExpanded('Favorites')).toBe(false);
    });

    it('closes the panel that reports that it closed', async () => {
      const { press, emit, isExpanded } = await setup();
      await press('Filters');

      await emit('app-filters-desktop', 'openChange', false);

      expect(isExpanded('Filters')).toBe(false);
    });

    it('keeps the new panel open when the panel it replaced reports that it closed', async () => {
      const { press, emit, isExpanded } = await setup();
      await press('Filters');
      await press('Favorites');

      await emit('app-filters-desktop', 'openChange', false);

      expect(isExpanded('Favorites')).toBe(true);
    });

    it('tells the filters how many stations match', async () => {
      const { loadStations, press, inputOf } = await setup();
      await loadStations([withFreeChargers, withoutFreeChargers], onlyFree);

      await press('Filters');

      expect(inputOf('app-filters-desktop', 'matchCount')).toBe(1);
    });

    it('closes the panels and the address results on a click on the empty map', async () => {
      const { press, emit, isExpanded, searchStore } = await setup();
      await press('Favorites');

      await emit('app-station-map', 'backgroundClicked');

      expect(isExpanded('Favorites')).toBe(false);
      expect(searchStore.closePanel).toHaveBeenCalledTimes(2);
    });

    it('closes the panels when a station is clicked on the map', async () => {
      const { press, emit, isExpanded } = await setup();
      await press('Filters');

      await emit('app-station-map', 'stationSelected', 7);

      expect(isExpanded('Filters')).toBe(false);
    });
  });

  describe('picking a favorite', () => {
    const picked = station({ id: 5, latitude: 60.1, longitude: 11.2 });

    async function setupAndPick() {
      const page = await setup();
      await page.press('Favorites');
      await page.emit('app-favorites-desktop', 'stationSelected', picked);
      return page;
    }

    it('selects the station', async () => {
      const { detailsStore } = await setupAndPick();

      expect(detailsStore.selectStation).toHaveBeenCalledExactlyOnceWith(5);
    });

    it('focuses the map on the station', async () => {
      const { mapInput } = await setupAndPick();

      expect(mapInput('focus')).toEqual({ latitude: 60.1, longitude: 11.2 });
    });

    it('closes the favorites', async () => {
      const { isExpanded } = await setupAndPick();

      expect(isExpanded('Favorites')).toBe(false);
    });
  });

  describe('status', () => {
    it('tells the status about the stations, the filter result and the details request', async () => {
      const { loadStations, detailsStore, changed, child } = await setup();
      await loadStations([withFreeChargers, withoutFreeChargers], onlyFull);

      detailsStore.status.set('loading');
      await changed();

      expect(child('app-map-status').properties).toEqual(
        expect.objectContaining({
          stationsStatus: 'resolved',
          stationCount: 2,
          matchCount: 1,
          detailsLoading: true,
        }),
      );
    });

    it('moves out from under the side panel while a station is shown', async () => {
      const { loadStations, presentStation, element } = await setup();
      await loadStations([withFreeChargers]);

      await presentStation(withFreeChargers.chargingStationId);

      expect(element.querySelector<HTMLElement>('app-map-status')?.style.paddingLeft).toBe('432px');
    });

    it('stays centred on the map while no station is shown', async () => {
      const { element } = await setup();

      expect(element.querySelector<HTMLElement>('app-map-status')?.style.paddingLeft).toBe('0px');
    });

    it('loads the stations again on Retry', async () => {
      const { emit, stationsStore } = await setup();

      await emit('app-map-status', 'retry');

      expect(stationsStore.reload).toHaveBeenCalledOnce();
    });

    it('clears the filters on Clear filters', async () => {
      const { emit, filtersStore } = await setup();

      await emit('app-map-status', 'clearFilters');

      expect(filtersStore.clearFilters).toHaveBeenCalledOnce();
    });
  });
});

import { TestBed } from '@angular/core/testing';
import { EMPTY_STATION_FILTERS } from '@features/filters/constants/empty-station-filters.const';
import { AvailabilityFilter } from '@features/filters/enums/availability-filter.enum';
import { OpeningFilter } from '@features/filters/enums/opening-filter.enum';
import { StationFilters } from '@features/filters/models/ui/station-filters.ui';
import { FiltersStore } from './filters.store';

describe('FiltersStore', () => {
  const key = 'stations.filters.v1';
  const openStations: StationFilters = { ...EMPTY_STATION_FILTERS, opening: [OpeningFilter.Open] };

  function setup({ saved }: { saved?: object } = {}) {
    onTestFinished(() => localStorage.removeItem(key));
    if (saved) localStorage.setItem(key, JSON.stringify(saved));
    const store = TestBed.inject(FiltersStore);
    const savedFilters = () => JSON.parse(localStorage.getItem(key)!);

    return { store, savedFilters };
  }

  it('starts with no filter selected', () => {
    const { store } = setup();

    expect(store.filters()).toEqual(EMPTY_STATION_FILTERS);
    expect(store.activeFilterCount()).toBe(0);
  });

  it('starts with the filters saved in an earlier session', () => {
    const { store } = setup({ saved: { availability: ['available'], opening: ['open'] } });

    expect(store.filters()).toEqual({
      availability: [AvailabilityFilter.Available],
      opening: [OpeningFilter.Open],
      connectorTypes: [],
    });
  });

  it('counts every selected option', () => {
    const { store } = setup({
      saved: { availability: ['available', 'unavailable'], opening: ['open'] },
    });

    expect(store.activeFilterCount()).toBe(3);
  });

  it('saves the filters when they change', () => {
    const { store, savedFilters } = setup();

    store.setFilters(openStations);

    expect(savedFilters()).toEqual(openStations);
  });

  it('changes one filter group and keeps the others', () => {
    const { store, savedFilters } = setup();
    store.setFilters(openStations);

    store.setFilter('availability', [AvailabilityFilter.Available]);

    expect(store.filters()).toEqual({
      ...openStations,
      availability: [AvailabilityFilter.Available],
    });
    expect(savedFilters()).toEqual(store.filters());
  });

  it('clears every filter and saves that', () => {
    const { store, savedFilters } = setup();
    store.setFilters(openStations);

    store.clearFilters();

    expect(store.filters()).toEqual(EMPTY_STATION_FILTERS);
    expect(savedFilters()).toEqual(EMPTY_STATION_FILTERS);
  });

  it('shows the filters of a shared link without overwriting the saved ones', () => {
    const { store, savedFilters } = setup({ saved: openStations });

    store.showFilters({ ...EMPTY_STATION_FILTERS, availability: [AvailabilityFilter.Available] });

    expect(store.filters().availability).toEqual([AvailabilityFilter.Available]);
    expect(savedFilters()).toEqual(openStations);
  });
});

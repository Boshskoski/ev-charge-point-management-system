import { TestBed } from '@angular/core/testing';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { EMPTY_STATION_FILTERS } from '@features/filters/constants/empty-station-filters.const';
import { AvailabilityFilter } from '@features/filters/enums/availability-filter.enum';
import { OpeningFilter } from '@features/filters/enums/opening-filter.enum';
import { StationFilters } from '@features/filters/models/ui/station-filters.ui';
import { StationFiltersStorageService } from './station-filters-storage.service';

describe('StationFiltersStorageService', () => {
  const key = 'stations.filters.v1';
  const openChademoFilters: StationFilters = {
    availability: [AvailabilityFilter.Available],
    opening: [OpeningFilter.Open],
    connectorTypes: [CPConnectorTypeID.CHAdeMO],
  };

  function setup() {
    onTestFinished(() => localStorage.removeItem(key));
    const storage = TestBed.inject(StationFiltersStorageService);

    return { storage };
  }

  function storeRaw(value: unknown): void {
    localStorage.setItem(key, JSON.stringify(value));
  }

  it('loads back the filters it saved', () => {
    const { storage } = setup();

    storage.save(openChademoFilters);

    expect(storage.load()).toEqual(openChademoFilters);
  });

  it('saves the filters under a versioned key', () => {
    const { storage } = setup();

    storage.save(openChademoFilters);

    expect(JSON.parse(localStorage.getItem(key)!)).toEqual(openChademoFilters);
  });

  it('loads no filters when nothing was saved', () => {
    const { storage } = setup();

    expect(storage.load()).toEqual(EMPTY_STATION_FILTERS);
  });

  it('drops unknown values from the saved filters', () => {
    const { storage } = setup();

    storeRaw({
      availability: ['available', 'bogus'],
      opening: ['closed', 1],
      connectorTypes: [7, 99, '6'],
    });

    expect(storage.load()).toEqual({
      availability: [AvailabilityFilter.Available],
      opening: [OpeningFilter.Closed],
      connectorTypes: [CPConnectorTypeID.CCS2],
    });
  });

  it('keeps a value only once when it was saved twice', () => {
    const { storage } = setup();

    storeRaw({ availability: ['available', 'available'], opening: [], connectorTypes: [4, 4] });

    expect(storage.load()).toEqual({
      ...EMPTY_STATION_FILTERS,
      availability: [AvailabilityFilter.Available],
      connectorTypes: [CPConnectorTypeID.Type2],
    });
  });

  it('loads an empty group for a group that is not a list', () => {
    const { storage } = setup();

    storeRaw({ availability: 'available', opening: null });

    expect(storage.load()).toEqual(EMPTY_STATION_FILTERS);
  });

  it.each(['"text"', '42', 'null', '[]', '{broken'])(
    'loads no filters when the storage holds %s',
    (stored) => {
      const { storage } = setup();

      vi.spyOn(console, 'error').mockReturnValue(undefined);
      localStorage.setItem(key, stored);

      expect(storage.load()).toEqual(EMPTY_STATION_FILTERS);
    },
  );
});

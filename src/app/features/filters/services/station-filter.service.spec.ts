import { TestBed } from '@angular/core/testing';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { stationConnectorDto, stations } from '@core/testing/station.fixtures';
import { EMPTY_STATION_FILTERS } from '@features/filters/constants/empty-station-filters.const';
import { AvailabilityFilter } from '@features/filters/enums/availability-filter.enum';
import { OpeningFilter } from '@features/filters/enums/opening-filter.enum';
import { StationFilters } from '@features/filters/models/ui/station-filters.ui';
import { StationFilterService } from './station-filter.service';

describe('StationFilterService', () => {
  const chademo = stationConnectorDto({
    cpConnectorTypeId: CPConnectorTypeID.CHAdeMO,
    name: 'CHAdeMO',
  });
  const ccs2 = stationConnectorDto({ cpConnectorTypeId: CPConnectorTypeID.CCS2, name: 'CCS2' });

  const allStations = stations(
    { id: 1, availableBoxes: 3, isOpen: true },
    { id: 2, availableBoxes: 0, isOpen: true, connectors: [chademo] },
    { id: 3, availableBoxes: 5, isOpen: false, connectors: [ccs2] },
    { id: 4, availableBoxes: 0, isOpen: false, connectors: [] },
    { id: 5, availableBoxes: 1, isOpen: true, connectors: [chademo, ccs2] },
  );

  function setup() {
    const service = TestBed.inject(StationFilterService);

    return { service };
  }

  function idsMatching(filters: Partial<StationFilters>): number[] {
    const { service } = setup();

    return service
      .filterStations(allStations, { ...EMPTY_STATION_FILTERS, ...filters })
      .map((station) => station.chargingStationId);
  }

  describe('filtering', () => {
    it('returns the very same list when no filter is selected', () => {
      const { service } = setup();

      expect(service.filterStations(allStations, EMPTY_STATION_FILTERS)).toBe(allStations);
    });

    it.each([
      ['with free chargers', AvailabilityFilter.Available, [1, 3, 5]],
      ['without free chargers', AvailabilityFilter.Unavailable, [2, 4]],
    ])('keeps the stations %s', (_, availability, ids) => {
      expect(idsMatching({ availability: [availability] })).toEqual(ids);
    });

    it.each([
      ['open', OpeningFilter.Open, [1, 2, 5]],
      ['closed', OpeningFilter.Closed, [3, 4]],
    ])('keeps the %s stations', (_, opening, ids) => {
      expect(idsMatching({ opening: [opening] })).toEqual(ids);
    });

    it('keeps the stations that have any of the selected connector types', () => {
      expect(
        idsMatching({ connectorTypes: [CPConnectorTypeID.Type2, CPConnectorTypeID.CCS2] }),
      ).toEqual([1, 3, 5]);
    });

    it('matches a station with several connector types by any of them', () => {
      expect(idsMatching({ connectorTypes: [CPConnectorTypeID.CHAdeMO] })).toEqual([2, 5]);
    });

    it.each([
      [
        'availability',
        { availability: [AvailabilityFilter.Available, AvailabilityFilter.Unavailable] },
      ],
      ['opening', { opening: [OpeningFilter.Open, OpeningFilter.Closed] }],
    ])('keeps every station when both %s options are selected', (_, filters) => {
      expect(idsMatching(filters)).toEqual([1, 2, 3, 4, 5]);
    });

    it('keeps only the stations that match every group', () => {
      expect(
        idsMatching({
          availability: [AvailabilityFilter.Available],
          opening: [OpeningFilter.Open],
          connectorTypes: [CPConnectorTypeID.CCS2],
        }),
      ).toEqual([5]);
    });

    it('returns no stations when nothing matches', () => {
      expect(
        idsMatching({
          availability: [AvailabilityFilter.Unavailable],
          opening: [OpeningFilter.Open],
          connectorTypes: [CPConnectorTypeID.CCS2],
        }),
      ).toEqual([]);
    });

    it('returns the original station objects, so the map can tell what changed', () => {
      const { service } = setup();

      const [closedFree, closedFull] = service.filterStations(allStations, {
        ...EMPTY_STATION_FILTERS,
        opening: [OpeningFilter.Closed],
      });

      expect(closedFree).toBe(allStations[2]);
      expect(closedFull).toBe(allStations[3]);
    });
  });

  describe('counting', () => {
    it('counts nothing when no filter is selected', () => {
      const { service } = setup();

      expect(service.countActive(EMPTY_STATION_FILTERS)).toBe(0);
    });

    it('counts every selected option of every group', () => {
      const { service } = setup();

      const filters: StationFilters = {
        availability: [AvailabilityFilter.Available, AvailabilityFilter.Unavailable],
        opening: [OpeningFilter.Open],
        connectorTypes: [CPConnectorTypeID.CHAdeMO],
      };

      expect(service.countActive(filters)).toBe(4);
    });
  });

  describe('comparing results', () => {
    it('treats a copy of the same stations in the same order as the same result', () => {
      const { service } = setup();

      expect(service.isSameResult(allStations, [...allStations])).toBe(true);
    });

    it.each([
      ['fewer stations', () => allStations.slice(1)],
      ['the same stations in another order', () => [...allStations].reverse()],
      ['new station objects', () => allStations.map((station) => ({ ...station }))],
    ])('treats %s as a different result', (_, other) => {
      const { service } = setup();

      expect(service.isSameResult(allStations, other())).toBe(false);
    });
  });
});

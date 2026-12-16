import { TestBed } from '@angular/core/testing';
import { convertToParamMap, Params, provideRouter, Router } from '@angular/router';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { EMPTY_STATION_FILTERS } from '@features/filters/constants/empty-station-filters.const';
import { AvailabilityFilter } from '@features/filters/enums/availability-filter.enum';
import { OpeningFilter } from '@features/filters/enums/opening-filter.enum';
import { MapUrlState } from '@pages/map/models/ui/map-url-state.ui';
import { ParsedMapUrlState } from '@pages/map/models/ui/parsed-map-url-state.ui';
import { MapQueryParamsService } from './map-query-params.service';

describe('MapQueryParamsService', () => {
  const bergenState: MapUrlState = {
    stationId: 7,
    query: 'Bergen',
    filters: {
      availability: [AvailabilityFilter.Unavailable],
      opening: [OpeningFilter.Open],
      connectorTypes: [CPConnectorTypeID.Type2],
    },
  };

  function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const service = TestBed.inject(MapQueryParamsService);

    return { service };
  }

  function parse(params: Params): ParsedMapUrlState {
    const { service } = setup();

    return service.parse(convertToParamMap(params));
  }

  describe('reading a URL', () => {
    it('reads the station, the search text and the filters', () => {
      expect(
        parse({ station: '34684', q: 'Karl Johans gate', status: 'available,open', type: '4,7' }),
      ).toEqual({
        stationId: 34684,
        query: 'Karl Johans gate',
        filters: {
          availability: [AvailabilityFilter.Available],
          opening: [OpeningFilter.Open],
          connectorTypes: [CPConnectorTypeID.Type2, CPConnectorTypeID.CCS2],
        },
      });
    });

    it('reads an empty URL as no station, no search and no filters', () => {
      expect(parse({})).toEqual({ stationId: undefined, query: undefined, filters: undefined });
    });

    it.each(['abc', '0', '-5', '1.5', '012', '', '99999999999999999999'])(
      'ignores the station id %j',
      (station) => {
        expect(parse({ station }).stationId).toBeUndefined();
      },
    );

    it('trims the search text', () => {
      expect(parse({ q: ' Oslo ' }).query).toBe('Oslo');
    });

    it('ignores a search text of only spaces', () => {
      expect(parse({ q: '   ' }).query).toBeUndefined();
    });

    it('drops unknown and duplicate filter values', () => {
      expect(parse({ status: 'closed,bogus,closed', type: '6,99' }).filters).toEqual({
        availability: [],
        opening: [OpeningFilter.Closed],
        connectorTypes: [CPConnectorTypeID.CHAdeMO],
      });
    });

    it('accepts a filter param that appears twice', () => {
      expect(parse({ status: ['closed', 'unavailable'] }).filters?.availability).toEqual([
        AvailabilityFilter.Unavailable,
      ]);
    });

    it('keeps the saved filters when the filter params hold only invalid values', () => {
      expect(parse({ status: 'bogus', type: '99' }).filters).toBeUndefined();
    });
  });

  describe('writing a URL', () => {
    it('writes every part of the state', () => {
      const { service } = setup();

      expect(service.serialize(bergenState)).toEqual({
        station: 7,
        q: 'Bergen',
        status: 'unavailable,open',
        type: '4',
      });
    });

    it('leaves out every param that has no value', () => {
      const { service } = setup();

      const emptyState: MapUrlState = {
        stationId: undefined,
        query: undefined,
        filters: EMPTY_STATION_FILTERS,
      };

      expect(service.serialize(emptyState)).toEqual({});
    });

    it('writes a readable URL that reads back to the same state', () => {
      const { service } = setup();
      const router = TestBed.inject(Router);

      const url = router.serializeUrl(
        router.createUrlTree([], { queryParams: service.serialize(bergenState) }),
      );

      expect(url).toBe('/?station=7&q=Bergen&status=unavailable,open&type=4');
      expect(service.parse(router.parseUrl(url).queryParamMap)).toEqual(bergenState);
    });
  });
});

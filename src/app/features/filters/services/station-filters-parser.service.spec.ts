import { TestBed } from '@angular/core/testing';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { EMPTY_STATION_FILTERS } from '@features/filters/constants/empty-station-filters.const';
import { AvailabilityFilter } from '@features/filters/enums/availability-filter.enum';
import { OpeningFilter } from '@features/filters/enums/opening-filter.enum';
import { StationFiltersParserService } from './station-filters-parser.service';

describe('StationFiltersParserService', () => {
  function setup() {
    const parser = TestBed.inject(StationFiltersParserService);

    return { parser };
  }

  it('keeps the known values of each group', () => {
    const { parser } = setup();

    expect(
      parser.parse({ availability: ['available'], opening: ['closed'], connectorTypes: [7] }),
    ).toEqual({
      availability: [AvailabilityFilter.Available],
      opening: [OpeningFilter.Closed],
      connectorTypes: [CPConnectorTypeID.CCS2],
    });
  });

  it('puts the values in a fixed order and keeps each one once', () => {
    const { parser } = setup();

    expect(
      parser.parse({
        availability: ['unavailable', 'available', 'available'],
        opening: ['closed', 'open'],
        connectorTypes: [7, 4, 7],
      }),
    ).toEqual({
      availability: [AvailabilityFilter.Available, AvailabilityFilter.Unavailable],
      opening: [OpeningFilter.Open, OpeningFilter.Closed],
      connectorTypes: [CPConnectorTypeID.Type2, CPConnectorTypeID.CCS2],
    });
  });

  it('drops the values that belong to another group or to no group', () => {
    const { parser } = setup();

    const mixed = ['available', 'open', 'bogus', 4];

    expect(parser.parse({ availability: mixed, opening: mixed, connectorTypes: mixed })).toEqual({
      availability: [AvailabilityFilter.Available],
      opening: [OpeningFilter.Open],
      connectorTypes: [CPConnectorTypeID.Type2],
    });
  });

  it('returns empty groups when the groups are missing', () => {
    const { parser } = setup();

    expect(parser.parse({})).toEqual(EMPTY_STATION_FILTERS);
  });

  it('returns empty groups for groups that are not lists', () => {
    const { parser } = setup();

    expect(parser.parse({ availability: 'available', opening: null, connectorTypes: 4 })).toEqual(
      EMPTY_STATION_FILTERS,
    );
  });
});

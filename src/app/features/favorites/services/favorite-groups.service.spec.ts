import { TestBed } from '@angular/core/testing';
import { stations } from '@core/testing/station.fixtures';
import { FavoriteGroupsService } from './favorite-groups.service';

describe('FavoriteGroupsService', () => {
  const [first, second, third] = stations({ id: 1 }, { id: 2 }, { id: 3 });
  const allStations = [first, second, third];

  function setup() {
    const service = TestBed.inject(FavoriteGroupsService);

    return { service };
  }

  it('returns no groups without favorites', () => {
    const { service } = setup();

    expect(service.groupFavorites(allStations, { stations: [] })).toEqual([]);
  });

  it('pairs every favorite with its station, in the order the favorites were saved', () => {
    const { service } = setup();

    const groups = service.groupFavorites(allStations, {
      stations: [
        { stationId: 3, connectors: [] },
        { stationId: 2, connectors: [] },
      ],
    });

    expect(groups.map((group) => group.station)).toEqual([third, second]);
  });

  it('keeps the favorite connectors of each station', () => {
    const { service } = setup();
    const connectors = [
      { id: 10, name: 'Point 10' },
      { id: 11, name: 'Point 11' },
    ];

    const [group] = service.groupFavorites(allStations, {
      stations: [{ stationId: 2, connectors }],
    });

    expect(group).toEqual({ chargingStationId: 2, station: second, connectors });
  });

  it('keeps a favorite whose station is no longer in the list, without a station', () => {
    const { service } = setup();

    const groups = service.groupFavorites(allStations, {
      stations: [{ stationId: 99, connectors: [] }],
    });

    expect(groups).toEqual([{ chargingStationId: 99, station: undefined, connectors: [] }]);
  });
});

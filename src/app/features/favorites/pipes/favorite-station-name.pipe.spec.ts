import { station } from '@core/testing/station.fixtures';
import { FavoriteStationNamePipe } from './favorite-station-name.pipe';

describe('FavoriteStationNamePipe', () => {
  it('shows the name of the station', () => {
    expect(
      new FavoriteStationNamePipe().transform({
        chargingStationId: 7,
        connectors: [],
        station: station({ name: 'Oslo S' }),
      }),
    ).toBe('Oslo S');
  });

  it('shows the id when the station is no longer in the list', () => {
    expect(
      new FavoriteStationNamePipe().transform({
        chargingStationId: 7,
        connectors: [],
        station: undefined,
      }),
    ).toBe('Station 7');
  });
});

import { TestBed } from '@angular/core/testing';
import { Favorites } from '@features/favorites/models/ui/favorites.ui';
import { FavoritesParserService } from './favorites-parser.service';

describe('FavoritesParserService', () => {
  const noFavorites: Favorites = { stations: [] };

  function setup() {
    const parser = TestBed.inject(FavoritesParserService);

    return { parser };
  }

  function parseStations(stations: unknown[]): Favorites {
    const { parser } = setup();

    return parser.parse({ stations });
  }

  it('keeps valid favorites as they are', () => {
    const { parser } = setup();

    const favorites: Favorites = {
      stations: [
        { stationId: 3, connectors: [{ id: 9, name: 'Aura 1' }] },
        { stationId: 1, connectors: [] },
      ],
    };

    expect(parser.parse(favorites)).toEqual(favorites);
  });

  it('keeps the first of two stations with the same id', () => {
    const favorites = parseStations([
      { stationId: 1, connectors: [{ id: 5, name: 'Aura 1' }] },
      { stationId: 1, connectors: [] },
    ]);

    expect(favorites.stations).toEqual([{ stationId: 1, connectors: [{ id: 5, name: 'Aura 1' }] }]);
  });

  it('gives a station without connectors an empty connector list', () => {
    expect(parseStations([{ stationId: 4 }]).stations).toEqual([{ stationId: 4, connectors: [] }]);
  });

  it.each([
    ['a text id', { stationId: '2', connectors: [] }],
    ['a decimal id', { stationId: 2.5, connectors: [] }],
    ['no station at all', null],
  ])('drops a station with %s', (_, station) => {
    expect(parseStations([station]).stations).toEqual([]);
  });

  it.each([
    ['a duplicate id', { id: 5, name: 'Aura 1 again' }],
    ['no name', { id: 6 }],
    ['a text id', { id: '7', name: 'Aura 2' }],
    ['a text instead of a connector', 'text'],
    ['no connector at all', null],
  ])('drops a connector with %s', (_, connector) => {
    const favorites = parseStations([
      { stationId: 1, connectors: [{ id: 5, name: 'Aura 1' }, connector] },
    ]);

    expect(favorites.stations[0].connectors).toEqual([{ id: 5, name: 'Aura 1' }]);
  });

  it('returns no favorites when the stations are not a list', () => {
    const { parser } = setup();

    expect(parser.parse({ stations: 'x' })).toEqual(noFavorites);
  });

  it.each(['text', 42, null, undefined, {}])('returns no favorites for %j', (value) => {
    const { parser } = setup();

    expect(parser.parse(value)).toEqual(noFavorites);
  });
});

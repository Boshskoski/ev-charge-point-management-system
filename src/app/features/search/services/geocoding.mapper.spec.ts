import { TestBed } from '@angular/core/testing';
import { geocodedPlace, nominatimPlaceDto } from '@features/search/testing/search.fixtures';
import { GeocodingMapper } from './geocoding.mapper';

describe('GeocodingMapper', () => {
  function setup() {
    const mapper = TestBed.inject(GeocodingMapper);

    return { mapper };
  }

  it('renames the fields and turns the coordinates into numbers', () => {
    const { mapper } = setup();

    expect(mapper.placesDtoToUi([nominatimPlaceDto()])).toEqual([geocodedPlace()]);
  });

  it('maps every place of a response, in order', () => {
    const { mapper } = setup();

    const places = mapper.placesDtoToUi([
      nominatimPlaceDto({ place_id: 1 }),
      nominatimPlaceDto({ place_id: 2 }),
    ]);

    expect(places.map(({ placeId }) => placeId)).toEqual([1, 2]);
  });
});

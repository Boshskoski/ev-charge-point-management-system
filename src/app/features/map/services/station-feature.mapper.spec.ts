import { TestBed } from '@angular/core/testing';
import { station } from '@core/testing/station.fixtures';
import { mapPlace } from '@features/map/testing/map.fixtures';
import { StationFeatureMapper } from './station-feature.mapper';

describe('StationFeatureMapper', () => {
  function setup() {
    const mapper = TestBed.inject(StationFeatureMapper);

    return { mapper };
  }

  function ringPixelsAtLatitude(latitude: number): number {
    const { mapper } = setup();

    return mapper.positionUiToFeatureCollection({ latitude, longitude: 0, accuracy: 50 })
      .features[0].properties.accuracyPixelsAtReferenceZoom;
  }

  describe('stations', () => {
    it('maps a station to a GeoJSON point with only the properties the map draws', () => {
      const { mapper } = setup();

      expect(mapper.stationUiToFeature(station())).toEqual({
        type: 'Feature',
        id: 34684,
        geometry: { type: 'Point', coordinates: [10.657575, 59.933706] },
        properties: { chargingStationId: 34684, availableBoxes: 29, isOpen: true },
      });
    });

    it('finds the west, south, east and north edges around all stations', () => {
      const { mapper } = setup();

      const stations = [
        station({ latitude: 59.9, longitude: 10.6 }),
        station({ latitude: 60.1, longitude: 10.9 }),
        station({ latitude: 59.8, longitude: 10.5 }),
      ];

      expect(mapper.stationsUiToBounds(stations).toArray()).toEqual([
        [10.5, 59.8],
        [10.9, 60.1],
      ]);
    });
  });

  describe('searched place', () => {
    it('maps the place to one GeoJSON point', () => {
      const { mapper } = setup();

      expect(mapper.placeUiToFeatureCollection(mapPlace()).features).toEqual([
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10.7522, 59.9139] },
          properties: {},
        },
      ]);
    });

    it('maps no place to an empty collection', () => {
      const { mapper } = setup();

      expect(mapper.placeUiToFeatureCollection(undefined).features).toEqual([]);
    });

    it('turns the bounding box of the place into map bounds', () => {
      const { mapper } = setup();

      expect(mapper.placeUiToBounds(mapPlace()).toArray()).toEqual([
        [10.74, 59.91],
        [10.76, 59.915],
      ]);
    });
  });

  describe('user position', () => {
    it('maps the position to one GeoJSON point', () => {
      const { mapper } = setup();

      const [feature] = mapper.positionUiToFeatureCollection({
        latitude: 0,
        longitude: 10,
        accuracy: 100,
      }).features;

      expect(feature.geometry).toEqual({ type: 'Point', coordinates: [10, 0] });
    });

    it('turns the accuracy in metres into the radius of the ring in pixels at zoom 22', () => {
      const { mapper } = setup();

      const [feature] = mapper.positionUiToFeatureCollection({
        latitude: 0,
        longitude: 10,
        accuracy: 100,
      }).features;

      expect(feature.properties.accuracyPixelsAtReferenceZoom).toBeCloseTo(
        (100 * 2 ** 22) / 78271.517,
        3,
      );
    });

    it('draws the same accuracy as a larger ring towards the poles', () => {
      expect(ringPixelsAtLatitude(60)).toBeCloseTo(ringPixelsAtLatitude(0) * 2, 3);
    });

    it('maps no position to an empty collection', () => {
      const { mapper } = setup();

      expect(mapper.positionUiToFeatureCollection(undefined).features).toEqual([]);
    });
  });
});

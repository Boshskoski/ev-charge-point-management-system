import { TestBed } from '@angular/core/testing';
import { LngLat, Point } from 'maplibre-gl';
import { StationFeature } from '@features/map/types/station-map-feature.type';
import { SpiderfyLayoutService } from './spiderfy-layout.service';

describe('SpiderfyLayoutService', () => {
  const LEG_LENGTH = 48;

  function setup() {
    const layout = TestBed.inject(SpiderfyLayoutService);

    return { layout };
  }

  function stationFeature(chargingStationId: number): StationFeature {
    return {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [10, 60] },
      properties: { chargingStationId, availableBoxes: 1, isOpen: true },
    };
  }

  function legLengths(count: number): number[] {
    const { layout } = setup();

    return layout.legOffsets(count).map(([x, y]) => Math.round(Math.hypot(x, y)));
  }

  describe('spider', () => {
    const screen = {
      project: () => new Point(10, 20),
      unproject: ([x, y]: [number, number]) => new LngLat(x, y),
    };

    it('draws a leg from the cluster to each station, then the station at its end', () => {
      const { layout } = setup();

      const spider = layout.createSpider(screen, { lng: 10, lat: 60 }, [
        stationFeature(1),
        stationFeature(2),
      ]);

      expect(spider.features.map((feature) => feature.geometry)).toEqual([
        {
          type: 'LineString',
          coordinates: [
            [10, 60],
            [-38, 20],
          ],
        },
        { type: 'Point', coordinates: [-38, 20] },
        {
          type: 'LineString',
          coordinates: [
            [10, 60],
            [58, 20],
          ],
        },
        { type: 'Point', coordinates: [58, 20] },
      ]);
    });

    it('gives the leg and the point the properties of their station', () => {
      const { layout } = setup();

      const spider = layout.createSpider(screen, { lng: 10, lat: 60 }, [stationFeature(1)]);

      expect(spider.features.map((feature) => feature.properties)).toEqual([
        stationFeature(1).properties,
        stationFeature(1).properties,
      ]);
    });
  });

  describe('leg offsets', () => {
    it('gives one offset per station', () => {
      const { layout } = setup();

      expect(layout.legOffsets(0)).toEqual([]);
      expect(layout.legOffsets(5)).toHaveLength(5);
    });

    it('spreads two stations to opposite sides of the cluster', () => {
      const { layout } = setup();

      const [[leftX, leftY], [rightX, rightY]] = layout.legOffsets(2);

      expect([leftX, rightX]).toEqual([-LEG_LENGTH, LEG_LENGTH]);
      expect(Math.abs(leftY) + Math.abs(rightY)).toBe(0);
    });

    it('places a few stations on one circle', () => {
      expect(new Set(legLengths(6))).toEqual(new Set([LEG_LENGTH]));
    });

    it('never places two stations on the same spot', () => {
      const { layout } = setup();

      const offsets = layout.legOffsets(6);

      expect(new Set(offsets.map(([x, y]) => `${x},${y}`)).size).toBe(6);
    });

    it('grows the circle so that many stations keep their spacing', () => {
      const { layout } = setup();

      const [first, second] = layout.legOffsets(30);

      expect(legLengths(30)[0]).toBeGreaterThan(LEG_LENGTH);
      expect(Math.hypot(first[0] - second[0], first[1] - second[1])).toBeGreaterThanOrEqual(43);
    });
  });
});

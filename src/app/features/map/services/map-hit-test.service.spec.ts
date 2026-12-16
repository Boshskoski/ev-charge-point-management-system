import { TestBed } from '@angular/core/testing';
import type { MapGeoJSONFeature, MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import { STATION_MAP_CONFIG } from '@features/map/constants/station-map-config.const';
import { MapHitTestService } from './map-hit-test.service';

describe('MapHitTestService', () => {
  const point = { x: 1, y: 1 } as MapMouseEvent['point'];
  const { stationLayerId, spiderStationLayerId, clusterLayerId } = STATION_MAP_CONFIG;

  function setup(features: Record<string, object>) {
    const canvas = { style: { cursor: '' } };
    const map = {
      queryRenderedFeatures: (_point: unknown, { layers }: { layers: readonly string[] }) =>
        layers.flatMap((id) => (features[id] ? [features[id]] : [])),
      getCanvas: () => canvas,
    } as unknown as MapLibreMap;
    const hitTest = TestBed.inject(MapHitTestService);
    const moveMouse = () => hitTest.updateCursor({ target: map, point } as MapMouseEvent);

    return { map, hitTest, canvas, moveMouse };
  }

  it.each([
    ['on the map', stationLayerId],
    ['inside an open spider', spiderStationLayerId],
  ])('finds a station %s', (_, layerId) => {
    const station = { id: 'station' } as unknown as MapGeoJSONFeature;
    const { map, hitTest } = setup({ [layerId]: station });

    expect(hitTest.stationAt(map, point)).toBe(station);
    expect(hitTest.clusterAt(map, point)).toBeUndefined();
  });

  it('finds a cluster', () => {
    const cluster = { id: 'cluster' } as unknown as MapGeoJSONFeature;
    const { map, hitTest } = setup({ [clusterLayerId]: cluster });

    expect(hitTest.clusterAt(map, point)).toBe(cluster);
    expect(hitTest.stationAt(map, point)).toBeUndefined();
  });

  it.each([
    ['a station', stationLayerId],
    ['a cluster', clusterLayerId],
  ])('shows a pointer over %s', (_, layerId) => {
    const { canvas, moveMouse } = setup({ [layerId]: {} });

    moveMouse();

    expect(canvas.style.cursor).toBe('pointer');
  });

  it('shows the default cursor over the empty map', () => {
    const { canvas, moveMouse } = setup({});

    moveMouse();

    expect(canvas.style.cursor).toBe('');
  });
});

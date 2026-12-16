import { TestBed } from '@angular/core/testing';
import type { MapGeoJSONFeature, MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import { STATION_MAP_CONFIG } from '@features/map/constants/station-map-config.const';
import { mapPlace, mapPosition } from '@features/map/testing/map.fixtures';
import { OverlayInsets } from '@shared/models/ui/overlay-insets.ui';
import { StationMapCameraService } from './station-map-camera.service';

describe('StationMapCameraService', () => {
  const station = {
    geometry: { type: 'Point', coordinates: [10.5, 60.2] },
  } as unknown as MapGeoJSONFeature;
  const somewhere = { latitude: 60.1, longitude: 11.2 };
  const noOverlay = STATION_MAP_CONFIG.noInsets;
  const bottomSheet: OverlayInsets = { left: 0, bottom: 340 };
  const sidePanel: OverlayInsets = { left: 432, bottom: 0 };

  function setup({ zoom = 11, mapHeight = 732 } = {}) {
    const map = {
      easeTo: vi.fn(),
      fitBounds: vi.fn(),
      getZoom: () => zoom,
      getContainer: () => ({ clientHeight: mapHeight }),
    };
    const camera = TestBed.inject(StationMapCameraService);
    const mapLibre = map as unknown as MapLibreMap;
    const moveTarget = () => map.easeTo.mock.lastCall?.[0];
    const centerOffset = () => moveTarget()?.offset.map((pixels: number) => pixels || 0);
    const tapStationAt = (x: number, y: number, insets: OverlayInsets) =>
      camera.reveal(mapLibre, station, { x, y } as MapMouseEvent['point'], insets);

    return { map, camera, mapLibre, moveTarget, centerOffset, tapStationAt };
  }

  it('fits a searched place into view, no closer than the search zoom', () => {
    const { map, camera, mapLibre } = setup();

    camera.fitPlace(mapLibre, mapPlace());

    expect(map.fitBounds).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      padding: STATION_MAP_CONFIG.fitPadding,
      maxZoom: STATION_MAP_CONFIG.searchMaxZoom,
    });
  });

  it('centres on the user position, zoomed in to at least the locate zoom', () => {
    const { map, camera, mapLibre } = setup({ zoom: 11 });
    const { latitude, longitude } = mapPosition();

    camera.centerOn(mapLibre, mapPosition());

    expect(map.easeTo).toHaveBeenCalledExactlyOnceWith({
      center: { lng: longitude, lat: latitude },
      zoom: STATION_MAP_CONFIG.locateZoom,
    });
  });

  describe('focusing a station', () => {
    it('keeps a closer zoom when the map is already zoomed in further', () => {
      const { camera, mapLibre, moveTarget } = setup({ zoom: 17 });

      camera.focus(mapLibre, somewhere, noOverlay);

      expect(moveTarget()?.zoom).toBe(17);
    });

    it.each([
      ['nothing covers the map', noOverlay, [0, 0]],
      ['a bottom sheet covers the map: up by half of the sheet', bottomSheet, [0, -170]],
      ['a side panel covers the map: right by half of the panel', sidePanel, [216, 0]],
    ])('moves the centre when %s', (_, insets, offset) => {
      const { camera, mapLibre, centerOffset } = setup();

      camera.focus(mapLibre, somewhere, insets);

      expect(centerOffset()).toEqual(offset);
    });
  });

  describe('revealing a tapped station', () => {
    it('moves a station under the bottom sheet to the middle of the visible map', () => {
      const { tapStationAt, moveTarget, centerOffset } = setup();

      tapStationAt(200, 600, bottomSheet);

      expect(moveTarget()?.center).toEqual({ lng: 10.5, lat: 60.2 });
      expect(centerOffset()).toEqual([0, -170]);
    });

    it('moves a station under the side panel to the middle of the visible map', () => {
      const { tapStationAt, centerOffset } = setup();

      tapStationAt(200, 300, sidePanel);

      expect(centerOffset()).toEqual([216, 0]);
    });

    it('moves a station that is closer to the sheet than the reveal margin', () => {
      const { map, tapStationAt } = setup();

      tapStationAt(200, 372, bottomSheet);

      expect(map.easeTo).toHaveBeenCalled();
    });

    it.each([
      ['nothing covers the map', 0, 700, noOverlay, 732],
      ['the station is clearly above the bottom sheet', 200, 300, bottomSheet, 732],
      ['the station is right of the side panel', 700, 300, sidePanel, 732],
      ['the station is near the bottom edge next to a side panel', 700, 690, sidePanel, 700],
      ['the station is near the left edge above a bottom sheet', 10, 100, bottomSheet, 732],
    ])('leaves the map alone when %s', (_, x, y, insets, mapHeight) => {
      const { map, tapStationAt } = setup({ mapHeight });

      tapStationAt(x, y, insets);

      expect(map.easeTo).not.toHaveBeenCalled();
    });
  });

  describe('snapping the zoom', () => {
    it('rounds a fractional zoom to the nearest whole level, where raster tiles are sharp', () => {
      const { map, camera, mapLibre } = setup({ zoom: 10.6 });

      camera.snapZoom(mapLibre);

      expect(map.easeTo).toHaveBeenCalledExactlyOnceWith({ zoom: 11 });
    });

    it('leaves a whole zoom alone', () => {
      const { map, camera, mapLibre } = setup({ zoom: 11 });

      camera.snapZoom(mapLibre);

      expect(map.easeTo).not.toHaveBeenCalled();
    });
  });
});

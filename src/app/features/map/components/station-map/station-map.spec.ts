import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { GeoJSONSourceDiff, LngLatBounds } from 'maplibre-gl';
import { Station } from '@core/models/ui/station/station.ui';
import { stations } from '@core/testing/station.fixtures';
import { STATION_MAP_CONFIG } from '@features/map/constants/station-map-config.const';
import { MapPalette } from '@features/map/models/ui/map-palette.ui';
import { MapThemeService } from '@features/map/services/map-theme.service';
import { SpiderfyService } from '@features/map/services/spiderfy.service';
import { StationSourceService } from '@features/map/services/station-source.service';
import { mapPlace, mapPosition } from '@features/map/testing/map.fixtures';
import { StationMap } from './station-map';

class FakeMapLibre {
  zoom = 11;
  rendered: { station?: object; cluster?: object } = {};
  readonly layerIds = new Set<string>();
  readonly imageIds = new Set<string>();
  readonly canvas = { style: { cursor: '' } };
  readonly source = {
    updateData: vi.fn<(diff: GeoJSONSourceDiff) => Promise<void>>().mockResolvedValue(undefined),
    getClusterExpansionZoom: vi.fn<(clusterId: number) => Promise<number>>(),
    getClusterLeaves: vi
      .fn()
      .mockResolvedValue(
        [1, 2, 3].map((chargingStationId) => ({ properties: { chargingStationId } })),
      ),
  };
  readonly touchZoomRotate = { disableRotation: vi.fn() };
  readonly keyboard = { disableRotation: vi.fn() };
  readonly on = vi.fn();
  readonly addImage = vi.fn((id: string) => this.imageIds.add(id));
  readonly updateImage = vi.fn();
  readonly addLayer = vi.fn(({ id }: { id: string }) => this.layerIds.add(id));
  readonly setPaintProperty = vi.fn();
  readonly setFilter = vi.fn();
  readonly easeTo = vi.fn();
  readonly fitBounds = vi.fn();

  hasImage = (id: string) => this.imageIds.has(id);
  getLayer = (id: string) => this.layerIds.has(id);
  getSource = () => this.source;
  getZoom = () => this.zoom;
  getMaxZoom = () => STATION_MAP_CONFIG.maxZoom;
  getContainer = () => ({ clientHeight: 800 });
  getCanvas = () => this.canvas;
  project = ({ lng, lat }: { lng: number; lat: number }) => ({ x: lng * 10, y: lat * 10 });
  unproject = ([x, y]: [number, number]) => ({ lng: x / 10, lat: y / 10 });
  queryRenderedFeatures = (_point: unknown, { layers }: { layers: readonly string[] }) => {
    const found = layers.includes(STATION_MAP_CONFIG.clusterLayerId)
      ? this.rendered.cluster
      : this.rendered.station;
    return found ? [found] : [];
  };

  lastFilterOf(layerId: string): unknown {
    return this.setFilter.mock.calls.filter(([id]) => id === layerId).at(-1)?.[1];
  }

  moveMouse(): void {
    const [, onMouseMove] = this.on.mock.lastCall!;
    onMouseMove({ target: this, point: { x: 1, y: 1 } });
  }
}

describe('StationMap', () => {
  const lightPalette: MapPalette = {
    dark: false,
    primary: '#0054e9',
    primaryRgb: '0, 84, 233',
    primaryContrast: '#fff',
    success: '#2dd55b',
    successContrast: '#000',
    medium: '#636469',
    mediumContrast: '#fff',
    danger: '#c5000f',
    dangerRgb: '197, 0, 15',
    tertiary: '#6030ff',
    tertiaryRgb: '96, 48, 255',
  };
  const [oslo, lillestrom] = stations(
    { id: 1, latitude: 59.9, longitude: 10.7 },
    { id: 2, latitude: 60.4, longitude: 11.1 },
  );
  const sidePanel = { left: 432, bottom: 0 };
  const bottomSheet = { left: 0, bottom: 320 };

  function stationFeature(chargingStationId: number, { inSpider = false } = {}): object {
    return {
      source: inSpider ? STATION_MAP_CONFIG.spiderSourceId : STATION_MAP_CONFIG.stationsSourceId,
      properties: { chargingStationId },
      geometry: { type: 'Point', coordinates: [10.5, 60.2] },
    };
  }

  function clusterFeature(clusterId: number): object {
    return {
      source: STATION_MAP_CONFIG.stationsSourceId,
      properties: { cluster_id: clusterId },
      geometry: { type: 'Point', coordinates: [10.6, 60.3] },
    };
  }

  async function setup({
    shown = [oslo, lillestrom] as readonly Station[],
    focus = undefined as { latitude: number; longitude: number } | undefined,
  } = {}) {
    const palette = signal(lightPalette);
    TestBed.configureTestingModule({
      providers: [{ provide: MapThemeService, useValue: { palette } }],
    });
    TestBed.overrideComponent(StationMap, {
      set: {
        imports: [],
        schemas: [CUSTOM_ELEMENTS_SCHEMA],
        providers: [SpiderfyService, StationSourceService],
      },
    });

    const fixture = TestBed.createComponent(StationMap);
    fixture.componentRef.setInput('stations', shown);
    fixture.componentRef.setInput('focus', focus);
    const stationSelected = vi.fn();
    const backgroundClicked = vi.fn();
    fixture.componentInstance.stationSelected.subscribe(stationSelected);
    fixture.componentInstance.backgroundClicked.subscribe(backgroundClicked);
    await fixture.whenStable();

    const map = new FakeMapLibre();
    const mapElement = () => fixture.debugElement.query(By.css('mgl-map'));
    const initialBounds = () => mapElement().properties['fitBounds'] as LngLatBounds | undefined;
    const sourceFeatures = (id: string) =>
      (
        fixture.debugElement
          .queryAll(By.css('mgl-geojson-source'))
          .find((source) => source.properties['id'] === id)?.properties['data'] as {
          features: readonly unknown[];
        }
      ).features;
    const spiderFeatures = () => sourceFeatures(STATION_MAP_CONFIG.spiderSourceId);
    const lastMove = () => map.easeTo.mock.lastCall?.[0];

    async function settled(): Promise<void> {
      await fixture.whenStable();
    }

    async function set(input: string, value: unknown): Promise<void> {
      fixture.componentRef.setInput(input, value);
      await settled();
    }

    async function loadMap(): Promise<void> {
      mapElement().triggerEventHandler('mapLoad', map);
      await settled();
    }

    async function clickAt(x = 100, y = 100): Promise<void> {
      mapElement().triggerEventHandler('mapClick', { target: map, point: { x, y } });
      await settled();
    }

    async function zoomStarts(): Promise<void> {
      mapElement().triggerEventHandler('zoomStart');
      await settled();
    }

    const zoomEnds = () => mapElement().triggerEventHandler('zoomEnd', { target: map });

    return {
      map,
      palette,
      set,
      settled,
      loadMap,
      clickAt,
      zoomStarts,
      zoomEnds,
      initialBounds,
      sourceFeatures,
      spiderFeatures,
      lastMove,
      stationSelected,
      backgroundClicked,
    };
  }

  async function setupLoaded() {
    const view = await setup();
    await view.loadMap();
    return view;
  }

  describe('loading', () => {
    it('locks rotation, since the map is always north up', async () => {
      const { map } = await setupLoaded();

      expect(map.touchZoomRotate.disableRotation).toHaveBeenCalled();
      expect(map.keyboard.disableRotation).toHaveBeenCalled();
    });

    it('watches the mouse itself, outside Angular change detection', async () => {
      const { map } = await setupLoaded();

      expect(map.on).toHaveBeenCalledExactlyOnceWith('mousemove', expect.any(Function));
    });

    it('adds the station icons and every layer once', async () => {
      const { map } = await setupLoaded();

      expect(map.imageIds).toEqual(
        new Set([
          STATION_MAP_CONFIG.availableIconId,
          STATION_MAP_CONFIG.unavailableIconId,
          STATION_MAP_CONFIG.favoriteIconId,
        ]),
      );
      expect(map.layerIds).toContain(STATION_MAP_CONFIG.stationLayerId);
      expect(map.layerIds).toContain(STATION_MAP_CONFIG.clusterLayerId);
      expect(map.addLayer).toHaveBeenCalledTimes(map.layerIds.size);
    });

    it('repaints the layers and redraws the icons on a theme change, instead of adding them again', async () => {
      const { map, palette, settled } = await setupLoaded();
      map.addLayer.mockClear();

      palette.set({ ...lightPalette, dark: true, success: '#2fdf75' });
      await settled();

      expect(map.addLayer).not.toHaveBeenCalled();
      expect(map.setPaintProperty).toHaveBeenCalled();
      expect(map.updateImage).toHaveBeenCalledTimes(3);
    });
  });

  describe('stations', () => {
    it('sends nothing to the map before it has loaded', async () => {
      const { map } = await setup();

      expect(map.source.updateData).not.toHaveBeenCalled();
    });

    it('sends all stations once the map has loaded', async () => {
      const { map } = await setupLoaded();

      expect(map.source.updateData).toHaveBeenCalledOnce();
      expect(map.source.updateData.mock.lastCall?.[0].add).toHaveLength(2);
    });

    it('sends only the changes when the stations change', async () => {
      const { map, set } = await setupLoaded();

      await set('stations', [lillestrom]);

      expect(map.source.updateData.mock.lastCall?.[0].remove).toEqual([1]);
      expect(map.source.updateData.mock.lastCall?.[0].add).toEqual([]);
    });

    it('sends nothing when the new list holds the same stations', async () => {
      const { map, set } = await setupLoaded();
      map.source.updateData.mockClear();

      await set('stations', [oslo, lillestrom]);

      expect(map.source.updateData).not.toHaveBeenCalled();
    });

    it('rings the selected station', async () => {
      const { map, set } = await setupLoaded();

      await set('selectedStationId', 7);

      expect(JSON.stringify(map.lastFilterOf(STATION_MAP_CONFIG.selectedStationLayerId))).toContain(
        '["get","chargingStationId"],7',
      );
    });

    it('removes the ring when the selection is cleared', async () => {
      const { map, set } = await setupLoaded();
      await set('selectedStationId', 7);

      await set('selectedStationId', undefined);

      expect(map.lastFilterOf(STATION_MAP_CONFIG.selectedStationLayerId)).toBe(false);
    });

    it('badges the favorite stations', async () => {
      const { map, set } = await setupLoaded();

      await set('favoriteStationIds', [3, 7]);

      expect(JSON.stringify(map.lastFilterOf(STATION_MAP_CONFIG.favoriteStationLayerId))).toContain(
        '["literal",[3,7]]',
      );
    });

    it('removes the badges when there are no favorites', async () => {
      const { map, set } = await setupLoaded();
      await set('favoriteStationIds', [3, 7]);

      await set('favoriteStationIds', []);

      expect(map.lastFilterOf(STATION_MAP_CONFIG.favoriteStationLayerId)).toBe(false);
    });
  });

  describe('first view', () => {
    it('shows no stations yet while the list is empty', async () => {
      const { initialBounds } = await setup({ shown: [] });

      expect(initialBounds()).toBeUndefined();
    });

    it('fits the map to the first list of stations', async () => {
      const { set, initialBounds } = await setup({ shown: [] });

      await set('stations', [oslo, lillestrom]);

      expect(initialBounds()?.getSouth()).toBeCloseTo(59.9);
      expect(initialBounds()?.getNorth()).toBeCloseTo(60.4);
    });

    it('does not fit the map again when the list changes later', async () => {
      const { set, initialBounds } = await setup({ shown: [] });
      await set('stations', [oslo, lillestrom]);
      const firstBounds = initialBounds();

      await set('stations', [oslo]);

      expect(initialBounds()).toBe(firstBounds);
    });

    it('does not fit the map again after the filters hide every station', async () => {
      const { set, initialBounds } = await setup({ shown: [] });
      await set('stations', [oslo, lillestrom]);
      const firstBounds = initialBounds();
      await set('stations', []);

      await set('stations', [oslo]);

      expect(initialBounds()).toBe(firstBounds);
    });

    it('does not fit all stations when a station from a link is already in focus', async () => {
      const { initialBounds } = await setup({ focus: { latitude: 60, longitude: 11 } });

      expect(initialBounds()).toBeUndefined();
    });
  });

  describe('clicking a station', () => {
    it('selects the station', async () => {
      const { map, clickAt, stationSelected } = await setupLoaded();
      map.rendered.station = stationFeature(7);

      await clickAt();

      expect(stationSelected).toHaveBeenCalledExactlyOnceWith(7);
    });

    it('is not a click on the empty map', async () => {
      const { map, clickAt, backgroundClicked } = await setupLoaded();
      map.rendered.station = stationFeature(7);

      await clickAt();

      expect(backgroundClicked).not.toHaveBeenCalled();
    });

    it('pans a station under the side panel to the middle of the visible map', async () => {
      const { map, set, clickAt, lastMove } = await setupLoaded();
      await set('overlayInsets', sidePanel);
      map.rendered.station = stationFeature(7);

      await clickAt(200, 300);

      expect(lastMove()?.center).toEqual({ lng: 10.5, lat: 60.2 });
      expect(lastMove()?.offset[0]).toBe(216);
    });

    it('pans a station under the bottom sheet up into the visible map', async () => {
      const { map, set, clickAt, lastMove } = await setupLoaded();
      await set('overlayInsets', bottomSheet);
      map.rendered.station = stationFeature(7);

      await clickAt(200, 700);

      expect(lastMove()?.offset).toEqual([0, -160]);
    });

    it('does not move a station that is already visible next to the side panel', async () => {
      const { map, set, clickAt } = await setupLoaded();
      await set('overlayInsets', sidePanel);
      map.rendered.station = stationFeature(7);

      await clickAt(900, 300);

      expect(map.easeTo).not.toHaveBeenCalled();
    });

    it('does not move the map while no details are open', async () => {
      const { map, clickAt } = await setupLoaded();
      map.rendered.station = stationFeature(7);

      await clickAt(10, 790);

      expect(map.easeTo).not.toHaveBeenCalled();
    });
  });

  describe('clicking the empty map', () => {
    it('reports the click, so the page can close its panels', async () => {
      const { clickAt, backgroundClicked } = await setupLoaded();

      await clickAt();

      expect(backgroundClicked).toHaveBeenCalledOnce();
    });
  });

  describe('clicking a cluster that splits up within the max zoom', () => {
    async function setupWithCluster() {
      const view = await setupLoaded();
      view.map.rendered.cluster = clusterFeature(3);
      view.map.source.getClusterExpansionZoom.mockResolvedValue(13);
      return view;
    }

    it('zooms in to where the cluster splits up', async () => {
      const { map, clickAt } = await setupWithCluster();

      await clickAt();

      expect(map.source.getClusterExpansionZoom).toHaveBeenCalledExactlyOnceWith(3);
      expect(map.easeTo).toHaveBeenCalledExactlyOnceWith({
        center: { lng: 10.6, lat: 60.3 },
        zoom: 13,
      });
    });

    it('does not spread the stations out', async () => {
      const { clickAt, spiderFeatures } = await setupWithCluster();

      await clickAt();

      expect(spiderFeatures()).toHaveLength(0);
    });

    it('is not a click on the empty map', async () => {
      const { clickAt, backgroundClicked } = await setupWithCluster();

      await clickAt();

      expect(backgroundClicked).not.toHaveBeenCalled();
    });
  });

  describe('clicking a cluster that does not split up by zooming', () => {
    async function setupWithSpreadCluster() {
      const view = await setupLoaded();
      view.map.rendered.cluster = clusterFeature(3);
      view.map.source.getClusterExpansionZoom.mockResolvedValue(STATION_MAP_CONFIG.maxZoom + 1);
      await view.clickAt();
      return view;
    }

    it('spreads its stations out with a leg and a point each, without zooming', async () => {
      const { map, spiderFeatures } = await setupWithSpreadCluster();

      expect(map.easeTo).not.toHaveBeenCalled();
      expect(map.source.getClusterLeaves).toHaveBeenCalledExactlyOnceWith(3, Infinity, 0);
      expect(spiderFeatures()).toHaveLength(6);
    });

    it('closes the spread on a second click on the same cluster', async () => {
      const { clickAt, spiderFeatures } = await setupWithSpreadCluster();

      await clickAt();

      expect(spiderFeatures()).toHaveLength(0);
    });

    it('closes the spread when the map starts zooming', async () => {
      const { zoomStarts, spiderFeatures } = await setupWithSpreadCluster();

      await zoomStarts();

      expect(spiderFeatures()).toHaveLength(0);
    });

    it('closes the spread when the stations change', async () => {
      const { set, spiderFeatures } = await setupWithSpreadCluster();

      await set('stations', [oslo]);

      expect(spiderFeatures()).toHaveLength(0);
    });

    it('keeps the spread open when one of its stations is selected', async () => {
      const { map, clickAt, spiderFeatures } = await setupWithSpreadCluster();

      map.rendered = { station: stationFeature(2, { inSpider: true }) };
      await clickAt();

      expect(spiderFeatures()).toHaveLength(6);
    });

    it('closes the spread when a station outside it is selected', async () => {
      const { map, clickAt, spiderFeatures } = await setupWithSpreadCluster();

      map.rendered = { station: stationFeature(1) };
      await clickAt();

      expect(spiderFeatures()).toHaveLength(0);
    });
  });

  describe('moving the camera on request', () => {
    it('flies to a focused station at the focus zoom, clear of the details panel', async () => {
      const { set, lastMove } = await setupLoaded();
      await set('overlayInsets', sidePanel);

      await set('focus', { latitude: 60.1, longitude: 11.2 });

      expect(lastMove()?.center).toEqual({ lng: 11.2, lat: 60.1 });
      expect(lastMove()?.zoom).toBe(STATION_MAP_CONFIG.focusZoom);
      expect(lastMove()?.offset[0]).toBe(216);
    });

    it('keeps a closer zoom when the map is already zoomed in further', async () => {
      const { map, set, lastMove } = await setupLoaded();
      map.zoom = 17;

      await set('focus', { latitude: 60.1, longitude: 11.2 });

      expect(lastMove()?.zoom).toBe(17);
    });

    it('focuses the same place again for every new request', async () => {
      const { map, set } = await setupLoaded();

      await set('focus', { latitude: 60.1, longitude: 11.2 });
      await set('focus', { latitude: 60.1, longitude: 11.2 });

      expect(map.easeTo).toHaveBeenCalledTimes(2);
    });

    it('fits the map to a searched address and marks it', async () => {
      const { map, set, sourceFeatures } = await setupLoaded();

      await set('searchPlace', mapPlace());

      expect(map.fitBounds).toHaveBeenCalledExactlyOnceWith(
        expect.anything(),
        expect.objectContaining({ maxZoom: STATION_MAP_CONFIG.searchMaxZoom }),
      );
      expect(sourceFeatures(STATION_MAP_CONFIG.searchSourceId)).toHaveLength(1);
    });

    it('centres on the user position and marks it', async () => {
      const { map, set, sourceFeatures } = await setupLoaded();
      const { latitude, longitude } = mapPosition();

      await set('userPosition', mapPosition());

      expect(map.easeTo).toHaveBeenCalledExactlyOnceWith({
        center: { lng: longitude, lat: latitude },
        zoom: STATION_MAP_CONFIG.locateZoom,
      });
      expect(sourceFeatures(STATION_MAP_CONFIG.userLocationSourceId)).toHaveLength(1);
    });
  });

  describe('zooming', () => {
    it('snaps a fractional zoom to the nearest whole level after a pinch', async () => {
      const { map, zoomEnds } = await setup();
      map.zoom = 10.6;

      zoomEnds();

      expect(map.easeTo).toHaveBeenCalledExactlyOnceWith({ zoom: 11 });
    });

    it('leaves a whole zoom alone', async () => {
      const { map, zoomEnds } = await setup();
      map.zoom = 12;

      zoomEnds();

      expect(map.easeTo).not.toHaveBeenCalled();
    });
  });

  describe('cursor', () => {
    it.each([
      ['a station', { station: stationFeature(7) }],
      ['a cluster', { cluster: clusterFeature(3) }],
    ])('is a pointer over %s', async (_, rendered) => {
      const { map } = await setupLoaded();
      map.rendered = rendered;

      map.moveMouse();

      expect(map.canvas.style.cursor).toBe('pointer');
    });

    it('goes back to the default over the empty map', async () => {
      const { map } = await setupLoaded();
      map.rendered = { station: stationFeature(7) };
      map.moveMouse();

      map.rendered = {};
      map.moveMouse();

      expect(map.canvas.style.cursor).toBe('');
    });
  });
});

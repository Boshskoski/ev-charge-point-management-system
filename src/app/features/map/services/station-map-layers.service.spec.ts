import { TestBed } from '@angular/core/testing';
import type { MapLibreMap } from 'maplibre-gl';
import { STATION_MAP_CONFIG } from '@features/map/constants/station-map-config.const';
import { MapPalette } from '@features/map/models/ui/map-palette.ui';
import { StationIconService } from '@features/map/services/station-icon.service';
import { StationMapStyleService } from '@features/map/services/station-map-style.service';
import { StationMapLayersService } from './station-map-layers.service';

describe('StationMapLayersService', () => {
  const palette = { success: '#2dd55b', successContrast: '#000' } as MapPalette;
  const layers = [
    { id: 'clusters', type: 'circle', source: 'stations', paint: { 'circle-color': '#00f' } },
    { id: 'labels', type: 'symbol', source: 'stations' },
  ];
  const icons = [{ id: STATION_MAP_CONFIG.availableIconId, shape: 'bolt', color: '#000' }];
  const image = new ImageData(1, 1);
  const {
    selectedStationLayerId,
    selectedSpiderStationLayerId,
    favoriteStationLayerId,
    favoriteSpiderStationLayerId,
  } = STATION_MAP_CONFIG;

  function setup({ existingLayers = [] as string[] } = {}) {
    const layerIds = new Set(existingLayers);
    const imageIds = new Set<string>();
    const map = {
      hasImage: (id: string) => imageIds.has(id),
      addImage: vi.fn((id: string) => imageIds.add(id)),
      updateImage: vi.fn(),
      getLayer: (id: string) => layerIds.has(id),
      addLayer: vi.fn(({ id }: { id: string }) => layerIds.add(id)),
      setPaintProperty: vi.fn(),
      setFilter: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: StationMapStyleService,
          useValue: {
            create: () => layers,
            icons: () => icons,
            selectedFilter: (id?: number) => id ?? false,
            favoritesFilter: (ids: readonly number[]) => ids,
          },
        },
        { provide: StationIconService, useValue: { create: () => image } },
      ],
    });
    const layersService = TestBed.inject(StationMapLayersService);
    const mapLibre = map as unknown as MapLibreMap;

    return { map, layersService, show: () => layersService.show(mapLibre, palette), mapLibre };
  }

  describe('first time', () => {
    it('adds the icons at the pixel ratio they were drawn for', () => {
      const { map, show } = setup();

      show();

      expect(map.addImage).toHaveBeenCalledExactlyOnceWith(
        STATION_MAP_CONFIG.availableIconId,
        image,
        { pixelRatio: STATION_MAP_CONFIG.iconPixelRatio },
      );
    });

    it('adds every layer without repainting any', () => {
      const { map, show } = setup();

      show();

      expect(map.addLayer).toHaveBeenCalledTimes(2);
      expect(map.setPaintProperty).not.toHaveBeenCalled();
    });
  });

  describe('after a theme change', () => {
    it('redraws the icons instead of adding them again', () => {
      const { map, show } = setup();
      show();
      map.addImage.mockClear();

      show();

      expect(map.addImage).not.toHaveBeenCalled();
      expect(map.updateImage).toHaveBeenCalledExactlyOnceWith(
        STATION_MAP_CONFIG.availableIconId,
        image,
      );
    });

    it('repaints the layers instead of adding them again', () => {
      const { map, show } = setup();
      show();
      map.addLayer.mockClear();

      show();

      expect(map.addLayer).not.toHaveBeenCalled();
      expect(map.setPaintProperty).toHaveBeenCalledExactlyOnceWith(
        'clusters',
        'circle-color',
        '#00f',
      );
    });
  });

  describe('selected station', () => {
    it('waits until the ring layers exist', () => {
      const { map, layersService, mapLibre } = setup();

      layersService.showSelection(mapLibre, 7);

      expect(map.setFilter).not.toHaveBeenCalled();
    });

    it('rings the selected station on the map and in the spider', () => {
      const { map, layersService, mapLibre } = setup({
        existingLayers: [selectedStationLayerId, selectedSpiderStationLayerId],
      });

      layersService.showSelection(mapLibre, 7);

      expect(map.setFilter).toHaveBeenCalledWith(selectedStationLayerId, 7);
      expect(map.setFilter).toHaveBeenCalledWith(selectedSpiderStationLayerId, 7);
    });
  });

  describe('favorite stations', () => {
    it('badges the favorite stations on the map and in the spider', () => {
      const { map, layersService, mapLibre } = setup({
        existingLayers: [favoriteStationLayerId, favoriteSpiderStationLayerId],
      });

      layersService.showFavorites(mapLibre, [3, 7]);

      expect(map.setFilter).toHaveBeenCalledWith(favoriteStationLayerId, [3, 7]);
      expect(map.setFilter).toHaveBeenCalledWith(favoriteSpiderStationLayerId, [3, 7]);
    });
  });
});

import { TestBed } from '@angular/core/testing';
import { MapPalette } from '@features/map/models/ui/map-palette.ui';
import { StationMapStyleService } from './station-map-style.service';

describe('StationMapStyleService', () => {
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
  const darkPalette: MapPalette = { ...lightPalette, dark: true };
  const notAClusterFilter = ['!', ['has', 'point_count']];

  function setup() {
    const style = TestBed.inject(StationMapStyleService);

    return { style };
  }

  function layer(id: string, palette = lightPalette) {
    const { style } = setup();

    return (
      style.create(palette).find((candidate) => candidate.id === id) ??
      expect.fail(`No layer ${id}`)
    );
  }

  function paint(id: string, property: string, palette = lightPalette): unknown {
    return (layer(id, palette).paint as Record<string, unknown> | undefined)?.[property];
  }

  function layout(id: string, property: string): unknown {
    return (layer(id).layout as Record<string, unknown> | undefined)?.[property];
  }

  it('draws the tiles first and the spider stations on top', () => {
    const { style } = setup();

    expect(style.create(lightPalette).map(({ id }) => id)).toEqual([
      'tiles',
      'spider-legs',
      'user-location-accuracy',
      'user-location',
      'search-result-halo',
      'search-result',
      'station-clusters',
      'station-cluster-labels',
      'station-selected',
      'station-points',
      'station-icons',
      'station-favorites',
      'spider-station-selected',
      'spider-stations',
      'spider-station-icons',
      'spider-station-favorites',
    ]);
  });

  describe('tiles', () => {
    it('keeps the tiles light in the light theme', () => {
      expect(paint('tiles', 'raster-brightness-max')).toBe(1);
    });

    it('inverts the tiles in the dark theme', () => {
      expect(paint('tiles', 'raster-brightness-min', darkPalette)).toBe(0.9);
      expect(paint('tiles', 'raster-brightness-max', darkPalette)).toBe(0.1);
    });
  });

  describe('stations', () => {
    it('colours a station by whether it has free chargers', () => {
      expect(paint('station-points', 'circle-color')).toEqual([
        'case',
        ['>', ['get', 'availableBoxes'], 0],
        '#2dd55b',
        '#636469',
      ]);
    });

    it('fades closed stations', () => {
      expect(paint('station-points', 'circle-opacity')).toEqual([
        'case',
        ['==', ['get', 'isOpen'], true],
        1,
        0.55,
      ]);
    });

    it('marks a station with a bolt, not a number, so a number on the map always counts stations', () => {
      expect(layout('station-icons', 'icon-image')).toEqual([
        'case',
        ['>', ['get', 'availableBoxes'], 0],
        'station-icon-available',
        'station-icon-unavailable',
      ]);
      expect(layout('station-icons', 'text-field')).toBeUndefined();
    });

    it('fades the bolt of a closed station together with its circle', () => {
      expect(paint('station-icons', 'icon-opacity')).toEqual(
        paint('station-points', 'circle-opacity'),
      );
    });

    it('draws the bolt in the contrast colour of the station circle', () => {
      const { style } = setup();

      expect(style.icons(lightPalette).filter(({ shape }) => shape === 'bolt')).toEqual([
        { id: 'station-icon-available', shape: 'bolt', color: '#000' },
        { id: 'station-icon-unavailable', shape: 'bolt', color: '#fff' },
      ]);
    });

    it('draws spider stations exactly like map stations', () => {
      expect(layer('spider-stations').paint).toEqual(layer('station-points').paint);
      expect(layer('spider-station-icons').layout).toEqual(layer('station-icons').layout);
    });
  });

  describe('clusters', () => {
    it('colours clusters with the primary colour of the theme', () => {
      expect(paint('station-clusters', 'circle-color')).toBe('#0054e9');
      expect(paint('station-clusters', 'circle-stroke-color')).toBe('rgba(0, 84, 233, 0.25)');
    });

    it('labels a cluster with how many stations it holds', () => {
      expect(layout('station-cluster-labels', 'text-field')).toEqual([
        'get',
        'point_count_abbreviated',
      ]);
    });
  });

  describe('selected station', () => {
    it('rings no station until one is selected', () => {
      const { style } = setup();

      expect(layer('station-selected').filter).toBe(false);
      expect(layer('spider-station-selected').filter).toBe(false);
      expect(style.selectedFilter(undefined)).toBe(false);
    });

    it('rings the selected station, but never a cluster', () => {
      const { style } = setup();

      expect(style.selectedFilter(7)).toEqual([
        'all',
        notAClusterFilter,
        ['==', ['get', 'chargingStationId'], 7],
      ]);
    });

    it('draws the ring in plain white, so it does not look like a primary-coloured cluster', () => {
      expect(paint('station-selected', 'circle-color')).toBe('#fff');
      expect(paint('spider-station-selected', 'circle-color')).toBe('#fff');
      expect(paint('station-selected', 'circle-stroke-width')).toBeUndefined();
    });
  });

  describe('favorite stations', () => {
    it('badges no station without favorites', () => {
      const { style } = setup();

      expect(layer('station-favorites').filter).toBe(false);
      expect(layer('spider-station-favorites').filter).toBe(false);
      expect(style.favoritesFilter([])).toBe(false);
    });

    it('badges the favorite stations, but never a cluster', () => {
      const { style } = setup();

      expect(style.favoritesFilter([3, 7])).toEqual([
        'all',
        notAClusterFilter,
        ['in', ['get', 'chargingStationId'], ['literal', [3, 7]]],
      ]);
    });

    it('puts the badge in the top-right corner of the station', () => {
      expect(layout('station-favorites', 'icon-image')).toBe('station-icon-favorite');
      expect(paint('station-favorites', 'icon-translate')).toEqual([11, -11]);
    });

    it('draws the badge in the danger colour of the theme', () => {
      const { style } = setup();

      expect(style.icons(lightPalette).find(({ shape }) => shape === 'favoriteBadge')?.color).toBe(
        '#c5000f',
      );
    });
  });

  describe('searched address', () => {
    it('marks the address with the danger colour of the theme and a halo', () => {
      expect(paint('search-result', 'circle-color')).toBe('#c5000f');
      expect(paint('search-result-halo', 'circle-color')).toBe('rgba(197, 0, 15, 0.25)');
    });
  });

  describe('user location', () => {
    it('marks the location with the tertiary colour of the theme', () => {
      expect(paint('user-location', 'circle-color')).toBe('#6030ff');
      expect(paint('user-location-accuracy', 'circle-color')).toBe('rgba(96, 48, 255, 0.15)');
    });

    it('scales the accuracy ring with the zoom on the GPU', () => {
      expect(paint('user-location-accuracy', 'circle-radius')).toEqual([
        'interpolate',
        ['exponential', 2],
        ['zoom'],
        0,
        0,
        22,
        ['get', 'accuracyPixelsAtReferenceZoom'],
      ]);
    });
  });
});

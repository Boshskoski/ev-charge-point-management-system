import { TestBed } from '@angular/core/testing';
import { STATION_MAP_CONFIG } from '@features/map/constants/station-map-config.const';
import { StationIconService } from './station-icon.service';

describe('StationIconService', () => {
  const RED = [255, 0, 0, 255];
  const WHITE = [255, 255, 255, 255];
  const size = STATION_MAP_CONFIG.iconSize * STATION_MAP_CONFIG.iconPixelRatio;

  function setup(shape: 'bolt' | 'favoriteBadge') {
    const image = TestBed.inject(StationIconService).create(shape, '#ff0000');
    const pixel = (x: number, y: number) => {
      const index = (Math.round(y) * size + Math.round(x)) * 4;
      return Array.from(image.data.slice(index, index + 4));
    };
    const isTransparent = (x: number, y: number) => pixel(x, y)[3] === 0;

    return { image, pixel, isTransparent };
  }

  describe('bolt', () => {
    it('is drawn at the device pixel size of the icon', () => {
      const { image } = setup('bolt');

      expect(image.width).toBe(size);
      expect(image.height).toBe(size);
    });

    it('is drawn in the given colour', () => {
      const { pixel } = setup('bolt');

      expect(pixel(size / 2, size / 2)).toEqual(RED);
    });

    it('leaves the corners transparent', () => {
      const { isTransparent } = setup('bolt');

      expect(isTransparent(0, 0)).toBe(true);
    });
  });

  describe('favorite badge', () => {
    it('has a white heart in the middle', () => {
      const { pixel } = setup('favoriteBadge');

      expect(pixel(size / 2, size / 2)).toEqual(WHITE);
    });

    it('has a circle in the given colour around the heart', () => {
      const { pixel } = setup('favoriteBadge');

      expect(pixel(size / 2, size * 0.18)).toEqual(RED);
    });

    it('has a white border', () => {
      const { pixel } = setup('favoriteBadge');

      expect(pixel(size / 2, 1)).toEqual(WHITE);
    });

    it('leaves the corners transparent', () => {
      const { isTransparent } = setup('favoriteBadge');

      expect(isTransparent(0, 0)).toBe(true);
    });
  });
});

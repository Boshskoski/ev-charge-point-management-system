import { DOCUMENT, inject, Service } from '@angular/core';
import { STATION_MAP_CONFIG } from '@features/map/constants/station-map-config.const';
import { StationMapIconShape } from '@features/map/types/station-map-icon-shape.type';

@Service()
export class StationIconService {
  private static readonly BOLT_PATH =
    'M194.82 496a18.36 18.36 0 0 1-18.1-21.53v-.11L204.83 320H96a16 16 0 0 1-12.44-26.06L302.73 23a18.45 18.45 0 0 1 32.8 13.71c0 .3-.08.59-.13.89L307.19 192H416a16 16 0 0 1 12.44 26.06L209.24 489a18.45 18.45 0 0 1-14.42 7';
  private static readonly HEART_PATH =
    'M256 448a32 32 0 0 1-18-5.57c-78.59-53.35-112.62-89.93-131.39-112.8-40-48.75-59.15-98.8-58.61-153C48.63 114.52 98.46 64 159.08 64c44.08 0 74.61 24.83 92.39 45.51a6 6 0 0 0 9.06 0C278.31 88.81 308.84 64 352.92 64c60.62 0 110.45 50.52 111.08 112.64.54 54.21-18.63 104.26-58.61 153-18.77 22.87-52.8 59.45-131.39 112.8a32 32 0 0 1-18 5.56';
  private static readonly PATH_VIEWBOX = 512;

  private readonly document = inject(DOCUMENT);

  create(shape: StationMapIconShape, color: string): ImageData {
    const size = STATION_MAP_CONFIG.iconSize * STATION_MAP_CONFIG.iconPixelRatio;
    const canvas = this.document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D is not available');
    }
    if (shape === 'bolt') {
      this.drawPath(context, StationIconService.BOLT_PATH, color, 0, size);
    } else {
      this.drawFavoriteBadge(context, color, size);
    }
    return context.getImageData(0, 0, size, size);
  }

  private drawFavoriteBadge(context: CanvasRenderingContext2D, color: string, size: number): void {
    const border = size * 0.1;
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2 - border / 2, 0, 2 * Math.PI);
    context.fillStyle = color;
    context.fill();
    context.lineWidth = border;
    context.strokeStyle = '#fff';
    context.stroke();
    this.drawPath(context, StationIconService.HEART_PATH, '#fff', size * 0.26, size * 0.48);
  }

  private drawPath(context: CanvasRenderingContext2D, path: string, color: string, offset: number, size: number): void {
    context.save();
    context.translate(offset, offset);
    context.scale(size / StationIconService.PATH_VIEWBOX, size / StationIconService.PATH_VIEWBOX);
    context.fillStyle = color;
    context.fill(new Path2D(path));
    context.restore();
  }
}

import { inject, Service } from '@angular/core';
import type { MapLibreMap } from 'maplibre-gl';
import type { AllPaintProperties, FilterSpecification } from '@maplibre/maplibre-gl-style-spec';
import { STATION_MAP_CONFIG } from '@features/map/constants/station-map-config.const';
import { MapPalette } from '@features/map/models/ui/map-palette.ui';
import { StationMapIcon } from '@features/map/models/ui/station-map-icon.ui';
import { StationIconService } from '@features/map/services/station-icon.service';
import { StationMapStyleService } from '@features/map/services/station-map-style.service';
import { StationMapLayer } from '@features/map/types/station-map-layers.type';

@Service()
export class StationMapLayersService {
  private readonly mapStyleService = inject(StationMapStyleService);
  private readonly stationIcon = inject(StationIconService);

  show(map: MapLibreMap, palette: MapPalette): void {
    this.showIcons(map, this.mapStyleService.icons(palette));
    this.showLayers(map, this.mapStyleService.create(palette));
  }

  showSelection(map: MapLibreMap, stationId: number | undefined): void {
    this.setFilter(
      map,
      [STATION_MAP_CONFIG.selectedStationLayerId, STATION_MAP_CONFIG.selectedSpiderStationLayerId],
      this.mapStyleService.selectedFilter(stationId),
    );
  }

  showFavorites(map: MapLibreMap, stationIds: readonly number[]): void {
    this.setFilter(
      map,
      [STATION_MAP_CONFIG.favoriteStationLayerId, STATION_MAP_CONFIG.favoriteSpiderStationLayerId],
      this.mapStyleService.favoritesFilter(stationIds),
    );
  }

  private setFilter(map: MapLibreMap, layerIds: readonly string[], filter: FilterSpecification): void {
    for (const id of layerIds) {
      if (map.getLayer(id)) {
        map.setFilter(id, filter);
      }
    }
  }

  private showIcons(map: MapLibreMap, icons: readonly StationMapIcon[]): void {
    for (const { id, shape, color } of icons) {
      const image = this.stationIcon.create(shape, color);
      if (map.hasImage(id)) {
        map.updateImage(id, image);
      } else {
        map.addImage(id, image, { pixelRatio: STATION_MAP_CONFIG.iconPixelRatio });
      }
    }
  }

  private showLayers(map: MapLibreMap, layers: readonly StationMapLayer[]): void {
    for (const layer of layers) {
      if (!map.getLayer(layer.id)) {
        map.addLayer(layer);
        continue;
      }
      const paint = Object.entries(layer.paint ?? {}) as [
        keyof AllPaintProperties,
        AllPaintProperties[keyof AllPaintProperties],
      ][];
      for (const [name, value] of paint) {
        map.setPaintProperty(layer.id, name, value);
      }
    }
  }
}

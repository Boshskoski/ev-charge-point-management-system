import { StationMapIconShape } from '@features/map/types/station-map-icon-shape.type';

export interface StationMapIcon {
  readonly id: string;
  readonly shape: StationMapIconShape;
  readonly color: string;
}

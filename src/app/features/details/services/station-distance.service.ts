import { Service } from '@angular/core';
import { Station } from '@core/models/ui/station/station.ui';
import { DetailsOrigin } from '@features/details/models/ui/details-origin.ui';

@Service()
export class StationDistanceService {
  private static readonly EARTH_RADIUS_METERS = 6_371_008.8;

  metersBetween(origin: DetailsOrigin, { latitude, longitude }: Station): number {
    const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
    const latitudeDelta = toRadians(latitude - origin.latitude);
    const longitudeDelta = toRadians(longitude - origin.longitude);
    const a =
      Math.sin(latitudeDelta / 2) ** 2 +
      Math.cos(toRadians(origin.latitude)) *
        Math.cos(toRadians(latitude)) *
        Math.sin(longitudeDelta / 2) ** 2;
    return 2 * StationDistanceService.EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
  }
}

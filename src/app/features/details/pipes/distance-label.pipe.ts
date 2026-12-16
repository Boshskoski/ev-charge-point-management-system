import { formatNumber } from '@angular/common';
import { inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';
import { Station } from '@core/models/ui/station/station.ui';
import { DetailsOrigin } from '@features/details/models/ui/details-origin.ui';
import { StationDistanceService } from '@features/details/services/station-distance.service';

@Pipe({ name: 'distanceLabel' })
export class DistanceLabelPipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);
  private readonly distance = inject(StationDistanceService);

  transform(station: Station, origin: DetailsOrigin): string {
    const meters = this.distance.metersBetween(origin, station);
    if (meters < 1000) {
      return `${formatNumber(Math.max(10, Math.round(meters / 10) * 10), this.locale, '1.0-0')} m away`;
    }
    const kilometers = meters / 1000;
    return `${formatNumber(kilometers, this.locale, kilometers < 10 ? '1.1-1' : '1.0-0')} km away`;
  }
}

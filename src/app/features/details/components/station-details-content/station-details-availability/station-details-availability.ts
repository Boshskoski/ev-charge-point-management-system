import { Component, input } from '@angular/core';
import { Station } from '@core/models/ui/station/station.ui';
import { PowerRangePipe } from '@features/details/pipes/power-range.pipe';

@Component({
  selector: 'app-station-details-availability',
  imports: [PowerRangePipe],
  templateUrl: './station-details-availability.html',
  styleUrl: './station-details-availability.scss',
})
export class StationDetailsAvailability {
  readonly station = input.required<Station>();
}

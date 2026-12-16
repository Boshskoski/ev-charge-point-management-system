import { Component, input } from '@angular/core';
import { IonChip, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { navigate } from 'ionicons/icons';
import { Station } from '@core/models/ui/station/station.ui';
import { DetailsOrigin } from '@features/details/models/ui/details-origin.ui';
import { AddressLinePipe } from '@features/details/pipes/address-line.pipe';
import { DirectionsHrefPipe } from '@features/details/pipes/directions-href.pipe';
import { DistanceLabelPipe } from '@features/details/pipes/distance-label.pipe';
import { StationTypeLabelPipe } from '@features/details/pipes/station-type-label.pipe';

@Component({
  selector: 'app-station-details-header',
  imports: [
    IonChip,
    IonIcon,
    AddressLinePipe,
    DirectionsHrefPipe,
    DistanceLabelPipe,
    StationTypeLabelPipe,
  ],
  templateUrl: './station-details-header.html',
  styleUrl: './station-details-header.scss',
})
export class StationDetailsHeader {
  readonly station = input.required<Station>();
  readonly origin = input<DetailsOrigin>();

  constructor() {
    addIcons({ navigate });
  }
}

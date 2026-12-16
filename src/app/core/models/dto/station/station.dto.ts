import { ChargingStationType } from '@core/enums/station/charging-station-type.enum';
import { StationConnectorDto } from './station-connector.dto';

export interface StationDto {
  readonly id: number;
  readonly name: string;
  readonly address: string;
  readonly postCode: string;
  readonly town: string;
  readonly stateOrProvince: string | null;
  readonly country: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly kWhMin: number;
  readonly kWhMax: number;
  readonly isOpen: boolean;
  readonly availableBoxes: number;
  readonly occupiedBoxes: number;
  readonly offlineBoxes: number;
  readonly totalBoxes: number;
  readonly connectors: readonly StationConnectorDto[];
  readonly operatorName: string;
  readonly operatorLogoUrl: string;
  readonly chargingStationType: ChargingStationType;
}

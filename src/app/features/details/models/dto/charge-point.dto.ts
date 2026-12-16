import { ChargePointStatus } from '@features/details/enums/charge-point-status.enum';
import { ChargePointConnectorDto } from './charge-point-connector.dto';

export interface ChargePointDto {
  readonly id: number;
  readonly name: string;
  readonly isOpen: boolean;
  readonly currentStatus: ChargePointStatus;
  readonly maxKW: number;
  readonly volts: number;
  readonly connectorTypes: readonly ChargePointConnectorDto[];
  readonly chargerCode: string;
}

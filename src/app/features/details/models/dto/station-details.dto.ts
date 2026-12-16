import { ChargePointDto } from './charge-point.dto';
import { StationSummaryDto } from './station-summary.dto';
import { StationSupportInformationDto } from './station-support-information.dto';

export interface StationDetailsDto {
  readonly summary: StationSummaryDto;
  readonly supportInformation: StationSupportInformationDto;
  readonly ownedByCompanyName: string;
  readonly chargingPoints: readonly ChargePointDto[];
}

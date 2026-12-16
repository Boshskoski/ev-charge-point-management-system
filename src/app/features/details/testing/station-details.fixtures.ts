import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { ChargePointStatus } from '@features/details/enums/charge-point-status.enum';
import { TypeCostCharging } from '@features/details/enums/type-cost-charging.enum';
import { ChargePointDto } from '@features/details/models/dto/charge-point.dto';
import { StationDetailsDto } from '@features/details/models/dto/station-details.dto';
import { StationDetails } from '@features/details/models/ui/station-details.ui';
import { StationDetailsMapper } from '@features/details/services/station-details.mapper';

export function chargePointDto(overrides: Partial<ChargePointDto> = {}): ChargePointDto {
  return {
    id: 82387,
    name: 'Zaptec Go',
    isOpen: true,
    currentStatus: ChargePointStatus.Preparing,
    maxKW: 22.17025033688163,
    volts: 400,
    connectorTypes: [{ cpConnectorTypeId: CPConnectorTypeID.Type2, name: 'Type - 2' }],
    chargerCode: 'V10D',
    ...overrides,
  };
}

export function stationDetailsDto(overrides: Partial<StationDetailsDto> = {}): StationDetailsDto {
  return {
    summary: {
      pricingNow: {
        typeCostCharging: TypeCostCharging.PerkWh,
        chargingCostKWH: 0.5,
        costPriceVATPercentage: 25,
        currency: 'NOK',
        startupCostPrice: 0.5,
      },
    },
    supportInformation: {
      phoneNumber: '+47 000 00 000',
      supportEmail: 'support@example.com',
      supportWebsite: 'https://example.com',
      supportCustomerServiceUrl: 'https://support.example.com',
    },
    ownedByCompanyName: 'Example Charging AS',
    chargingPoints: [
      chargePointDto(),
      chargePointDto({
        id: 67272,
        name: 'Aura 1',
        currentStatus: ChargePointStatus.Available,
        chargerCode: 'YNYV',
      }),
    ],
    ...overrides,
  };
}

export function stationDetails(overrides: Partial<StationDetailsDto> = {}): StationDetails {
  return new StationDetailsMapper().stationDetailsDtoToUi(stationDetailsDto(overrides));
}

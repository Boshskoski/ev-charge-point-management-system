import { Service } from '@angular/core';
import { ChargePointConnectorDto } from '@features/details/models/dto/charge-point-connector.dto';
import { ChargePointDto } from '@features/details/models/dto/charge-point.dto';
import { StationDetailsDto } from '@features/details/models/dto/station-details.dto';
import { StationPricingDto } from '@features/details/models/dto/station-pricing.dto';
import { StationSupportInformationDto } from '@features/details/models/dto/station-support-information.dto';
import { ChargePointConnector } from '@features/details/models/ui/charge-point-connector.ui';
import { ChargePoint } from '@features/details/models/ui/charge-point.ui';
import { StationDetails } from '@features/details/models/ui/station-details.ui';
import { StationPricing } from '@features/details/models/ui/station-pricing.ui';
import { StationSupportInformation } from '@features/details/models/ui/station-support-information.ui';

@Service()
export class StationDetailsMapper {
  stationDetailsDtoToUi(details: StationDetailsDto): StationDetails {
    return {
      pricing: this.pricingDtoToUi(details.summary.pricingNow),
      support: this.supportInformationDtoToUi(details.supportInformation),
      ownedByCompanyName: details.ownedByCompanyName,
      chargingPoints: details.chargingPoints.map((point) => this.chargePointDtoToUi(point)),
    };
  }

  private pricingDtoToUi(pricing: StationPricingDto): StationPricing {
    return {
      typeCostCharging: pricing.typeCostCharging,
      chargingCostKWH: pricing.chargingCostKWH,
      costPriceVATPercentage: pricing.costPriceVATPercentage,
      currency: pricing.currency,
      startupCostPrice: pricing.startupCostPrice,
    };
  }

  private supportInformationDtoToUi(support: StationSupportInformationDto): StationSupportInformation {
    return {
      phoneNumber: support.phoneNumber,
      supportEmail: support.supportEmail,
      supportWebsite: support.supportWebsite,
      supportCustomerServiceUrl: support.supportCustomerServiceUrl,
    };
  }

  private chargePointDtoToUi(point: ChargePointDto): ChargePoint {
    return {
      chargePointId: point.id,
      name: point.name,
      isOpen: point.isOpen,
      currentStatus: point.currentStatus,
      maxKW: point.maxKW,
      volts: point.volts,
      connectorTypes: point.connectorTypes.map((connector) =>
        this.chargePointConnectorDtoToUi(connector),
      ),
      chargerCode: point.chargerCode,
    };
  }

  private chargePointConnectorDtoToUi(connector: ChargePointConnectorDto): ChargePointConnector {
    return {
      cpConnectorTypeId: connector.cpConnectorTypeId,
      name: connector.name,
    };
  }
}

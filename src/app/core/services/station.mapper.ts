import { Service } from '@angular/core';
import { StationConnectorDto } from '@core/models/dto/station/station-connector.dto';
import { StationDto } from '@core/models/dto/station/station.dto';
import { StationConnector } from '@core/models/ui/station/station-connector.ui';
import { Station } from '@core/models/ui/station/station.ui';

@Service()
export class StationMapper {
  stationsDtoToUi(stations: readonly StationDto[]): readonly Station[] {
    return stations.map((station) => this.stationDtoToUi(station));
  }

  stationDtoToUi(station: StationDto): Station {
    return {
      chargingStationId: station.id,
      name: station.name,
      address: station.address,
      postCode: station.postCode,
      town: station.town,
      stateOrProvince: station.stateOrProvince,
      country: station.country,
      latitude: station.latitude,
      longitude: station.longitude,
      kWhMin: station.kWhMin,
      kWhMax: station.kWhMax,
      isOpen: station.isOpen,
      availableBoxes: station.availableBoxes,
      offlineBoxes: station.offlineBoxes,
      occupiedBoxes: station.occupiedBoxes,
      totalBoxes: station.totalBoxes,
      connectors: station.connectors.map((connector) => this.connectorDtoToUi(connector)),
      operatorName: station.operatorName,
      operatorLogoUrl: station.operatorLogoUrl,
      chargingStationType: station.chargingStationType,
    };
  }

  private connectorDtoToUi(connector: StationConnectorDto): StationConnector {
    return {
      amount: connector.amount,
      available: connector.available,
      cpConnectorTypeId: connector.cpConnectorTypeId,
      name: connector.name,
    };
  }
}

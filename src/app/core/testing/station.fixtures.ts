import { ChargingStationType } from '@core/enums/station/charging-station-type.enum';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { StationConnectorDto } from '@core/models/dto/station/station-connector.dto';
import { StationDto } from '@core/models/dto/station/station.dto';
import { Station } from '@core/models/ui/station/station.ui';
import { StationMapper } from '@core/services/station.mapper';

export function stationDto(overrides: Partial<StationDto> = {}): StationDto {
  return {
    id: 34684,
    name: 'Ullernbyggene',
    address: 'Silurveien 42',
    postCode: '0380',
    town: 'Oslo',
    stateOrProvince: 'Oslo',
    country: 'Norway',
    latitude: 59.933706,
    longitude: 10.657575,
    kWhMin: 22.2,
    kWhMax: 22.2,
    isOpen: true,
    availableBoxes: 29,
    occupiedBoxes: 3,
    offlineBoxes: 0,
    totalBoxes: 32,
    connectors: [stationConnectorDto()],
    operatorName: 'Example Charging',
    operatorLogoUrl: 'mock/logos/example-charging.svg',
    chargingStationType: ChargingStationType.ApartmentBuilding,
    ...overrides,
  };
}

export function stationConnectorDto(overrides: Partial<StationConnectorDto> = {}): StationConnectorDto {
  return {
    amount: 32,
    available: 29,
    cpConnectorTypeId: CPConnectorTypeID.Type2,
    name: 'Type - 2',
    ...overrides,
  };
}

export function station(overrides: Partial<StationDto> = {}): Station {
  return new StationMapper().stationDtoToUi(stationDto(overrides));
}

export function stations(...overrides: Partial<StationDto>[]): readonly Station[] {
  return overrides.map((override) => station(override));
}

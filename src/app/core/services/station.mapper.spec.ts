import { TestBed } from '@angular/core/testing';
import { ChargingStationType } from '@core/enums/station/charging-station-type.enum';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { stationDto } from '@core/testing/station.fixtures';
import { StationMapper } from './station.mapper';

describe('StationMapper', () => {
  function setup() {
    const mapper = TestBed.inject(StationMapper);

    return { mapper };
  }

  it('maps the station fields the app uses, with camelCase names', () => {
    const { mapper } = setup();

    expect(mapper.stationDtoToUi(stationDto())).toEqual({
      chargingStationId: 34684,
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
      offlineBoxes: 0,
      occupiedBoxes: 3,
      totalBoxes: 32,
      connectors: [
        { amount: 32, available: 29, cpConnectorTypeId: CPConnectorTypeID.Type2, name: 'Type - 2' },
      ],
      operatorName: 'Example Charging',
      operatorLogoUrl: 'mock/logos/example-charging.svg',
      chargingStationType: ChargingStationType.ApartmentBuilding,
    });
  });

  it('keeps a missing state or province as null', () => {
    const { mapper } = setup();

    expect(mapper.stationDtoToUi(stationDto({ stateOrProvince: null })).stateOrProvince).toBeNull();
  });

  it('maps every connector of a station', () => {
    const { mapper } = setup();

    const station = mapper.stationDtoToUi(
      stationDto({
        connectors: [
          {
            amount: 57,
            available: 50,
            cpConnectorTypeId: CPConnectorTypeID.CHAdeMO,
            name: 'CHAdeMO',
          },
          {
            amount: 4,
            available: 4,
            cpConnectorTypeId: CPConnectorTypeID.CCS2,
            name: 'CCS2',
          },
        ],
      }),
    );

    expect(station.connectors).toEqual([
      { amount: 57, available: 50, cpConnectorTypeId: CPConnectorTypeID.CHAdeMO, name: 'CHAdeMO' },
      { amount: 4, available: 4, cpConnectorTypeId: CPConnectorTypeID.CCS2, name: 'CCS2' },
    ]);
  });

  it('keeps the stations in the order of the API', () => {
    const { mapper } = setup();

    const stations = mapper.stationsDtoToUi([stationDto({ id: 2 }), stationDto({ id: 1 })]);

    expect(stations.map((station) => station.chargingStationId)).toEqual([2, 1]);
  });

  it('maps an empty result to an empty list', () => {
    const { mapper } = setup();

    expect(mapper.stationsDtoToUi([])).toEqual([]);
  });
});

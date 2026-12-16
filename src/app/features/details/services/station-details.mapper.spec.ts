import { TestBed } from '@angular/core/testing';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { ChargePointStatus } from '@features/details/enums/charge-point-status.enum';
import { TypeCostCharging } from '@features/details/enums/type-cost-charging.enum';
import { chargePointDto, stationDetailsDto } from '@features/details/testing/station-details.fixtures';
import { StationDetailsMapper } from './station-details.mapper';

describe('StationDetailsMapper', () => {
  function setup() {
    const mapper = TestBed.inject(StationDetailsMapper);

    return { mapper };
  }

  it('maps the details fields the app uses, without the API wrapper objects', () => {
    const { mapper } = setup();

    const details = mapper.stationDetailsDtoToUi(
      stationDetailsDto({ chargingPoints: [chargePointDto()] }),
    );

    expect(details).toEqual({
      pricing: {
        typeCostCharging: TypeCostCharging.PerkWh,
        chargingCostKWH: 0.5,
        costPriceVATPercentage: 25,
        currency: 'NOK',
        startupCostPrice: 0.5,
      },
      support: {
        phoneNumber: '+47 000 00 000',
        supportEmail: 'support@example.com',
        supportWebsite: 'https://example.com',
        supportCustomerServiceUrl: 'https://support.example.com',
      },
      ownedByCompanyName: 'Example Charging AS',
      chargingPoints: [
        {
          chargePointId: 82387,
          name: 'Zaptec Go',
          isOpen: true,
          currentStatus: ChargePointStatus.Preparing,
          maxKW: 22.17025033688163,
          volts: 400,
          connectorTypes: [{ cpConnectorTypeId: CPConnectorTypeID.Type2, name: 'Type - 2' }],
          chargerCode: 'V10D',
        },
      ],
    });
  });

  it('keeps the charge points in the order of the API, each with its own status', () => {
    const { mapper } = setup();

    const details = mapper.stationDetailsDtoToUi(
      stationDetailsDto({
        chargingPoints: [
          chargePointDto({ id: 2, currentStatus: ChargePointStatus.Available }),
          chargePointDto({ id: 1, currentStatus: ChargePointStatus.Preparing }),
        ],
      }),
    );

    expect(
      details.chargingPoints.map(({ chargePointId, currentStatus }) => ({
        chargePointId,
        currentStatus,
      })),
    ).toEqual([
      { chargePointId: 2, currentStatus: ChargePointStatus.Available },
      { chargePointId: 1, currentStatus: ChargePointStatus.Preparing },
    ]);
  });

  it('maps a station without charge points to an empty list', () => {
    const { mapper } = setup();

    expect(
      mapper.stationDetailsDtoToUi(stationDetailsDto({ chargingPoints: [] })).chargingPoints,
    ).toEqual([]);
  });
});

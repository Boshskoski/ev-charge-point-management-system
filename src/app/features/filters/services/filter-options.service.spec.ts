import { TestBed } from '@angular/core/testing';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { stationConnectorDto, stations } from '@core/testing/station.fixtures';
import { FilterOptionsService } from './filter-options.service';

describe('FilterOptionsService', () => {
  const chademo = stationConnectorDto({
    cpConnectorTypeId: CPConnectorTypeID.CHAdeMO,
    name: 'CHAdeMO',
  });
  const ccs2 = stationConnectorDto({ cpConnectorTypeId: CPConnectorTypeID.CCS2, name: 'CCS2' });
  const type2 = stationConnectorDto({
    cpConnectorTypeId: CPConnectorTypeID.Type2,
    name: 'Type - 2',
  });

  function setup() {
    const service = TestBed.inject(FilterOptionsService);
    const connectorTypeOptions = (...connectorsPerStation: (typeof chademo)[][]) =>
      service.connectorTypeOptions(
        stations(
          ...connectorsPerStation.map((connectors, index) => ({ id: index + 1, connectors })),
        ),
      );

    return { connectorTypeOptions };
  }

  it('offers every connector type of the loaded stations, labelled with its API name', () => {
    const { connectorTypeOptions } = setup();

    expect(connectorTypeOptions([ccs2], [type2], [chademo])).toEqual([
      { value: CPConnectorTypeID.Type2, label: 'Type - 2' },
      { value: CPConnectorTypeID.CHAdeMO, label: 'CHAdeMO' },
      { value: CPConnectorTypeID.CCS2, label: 'CCS2' },
    ]);
  });

  it('offers a connector type once, even when many stations have it', () => {
    const { connectorTypeOptions } = setup();

    expect(connectorTypeOptions([chademo], [chademo, ccs2], [chademo])).toEqual([
      { value: CPConnectorTypeID.CHAdeMO, label: 'CHAdeMO' },
      { value: CPConnectorTypeID.CCS2, label: 'CCS2' },
    ]);
  });

  it('offers no connector types without stations', () => {
    const { connectorTypeOptions } = setup();

    expect(connectorTypeOptions()).toEqual([]);
  });

  it('skips stations without connectors', () => {
    const { connectorTypeOptions } = setup();

    expect(connectorTypeOptions([], [ccs2])).toEqual([
      { value: CPConnectorTypeID.CCS2, label: 'CCS2' },
    ]);
  });
});

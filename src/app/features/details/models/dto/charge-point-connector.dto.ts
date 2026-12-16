import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';

export interface ChargePointConnectorDto {
  readonly cpConnectorTypeId: CPConnectorTypeID;
  readonly name: string;
}

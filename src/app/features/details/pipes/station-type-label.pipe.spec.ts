import { ChargingStationType } from '@core/enums/station/charging-station-type.enum';
import { StationTypeLabelPipe } from './station-type-label.pipe';

describe('StationTypeLabelPipe', () => {
  it.each([
    [ChargingStationType.ApartmentBuilding, 'Apartment building'],
    [ChargingStationType.PrivateParking, 'Private parking'],
    [ChargingStationType.HomeCharger, 'Home charger'],
    [ChargingStationType.Public, 'Public'],
  ])('labels %s as "%s"', (type, label) => {
    expect(new StationTypeLabelPipe().transform(type)).toBe(label);
  });
});

import { TestBed } from '@angular/core/testing';
import { station } from '@core/testing/station.fixtures';
import { StationDistanceService } from './station-distance.service';

describe('StationDistanceService', () => {
  const latitude = 59.933706;
  const longitude = 10.657575;

  function setup() {
    const service = TestBed.inject(StationDistanceService);
    const metersFrom = (originLatitude: number, originLongitude: number) =>
      service.metersBetween(
        { latitude: originLatitude, longitude: originLongitude },
        station({ latitude, longitude }),
      );

    return { metersFrom };
  }

  it('is zero at the station itself', () => {
    const { metersFrom } = setup();

    expect(metersFrom(latitude, longitude)).toBe(0);
  });

  it('measures one degree of latitude as about 111.2 km', () => {
    const { metersFrom } = setup();

    expect(metersFrom(latitude - 1, longitude)).toBeCloseTo(111195, -1);
  });

  it('measures the straight-line distance on the globe, across longitude too', () => {
    const { metersFrom } = setup();

    expect(metersFrom(59.9139, 10.7522) / 1000).toBeCloseTo(5.7, 1);
  });
});

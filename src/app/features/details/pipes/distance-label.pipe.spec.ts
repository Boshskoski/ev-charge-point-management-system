import { TestBed } from '@angular/core/testing';
import { station } from '@core/testing/station.fixtures';
import { DistanceLabelPipe } from './distance-label.pipe';

describe('DistanceLabelPipe', () => {
  const latitude = 59.933706;
  const longitude = 10.657575;

  function setup() {
    const pipe = TestBed.runInInjectionContext(() => new DistanceLabelPipe());
    const labelAtDegreesSouth = (degrees: number) =>
      pipe.transform(station({ latitude, longitude }), { latitude: latitude - degrees, longitude });

    return { labelAtDegreesSouth };
  }

  it('shows metres rounded to 10 below 1 km', () => {
    const { labelAtDegreesSouth } = setup();

    expect(labelAtDegreesSouth(0.001)).toBe('110 m away');
  });

  it('never shows 0 m at the station itself', () => {
    const { labelAtDegreesSouth } = setup();

    expect(labelAtDegreesSouth(0)).toBe('10 m away');
  });

  it('shows kilometres with one decimal below 10 km', () => {
    const { labelAtDegreesSouth } = setup();

    expect(labelAtDegreesSouth(0.05)).toBe('5.6 km away');
  });

  it('shows whole kilometres from 10 km', () => {
    const { labelAtDegreesSouth } = setup();

    expect(labelAtDegreesSouth(1)).toBe('111 km away');
  });
});

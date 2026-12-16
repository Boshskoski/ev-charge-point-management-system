import { TestBed } from '@angular/core/testing';
import { station } from '@core/testing/station.fixtures';
import { PowerRangePipe } from './power-range.pipe';

describe('PowerRangePipe', () => {
  function setup() {
    const pipe = TestBed.runInInjectionContext(() => new PowerRangePipe());
    const powerOf = (kWhMin: number, kWhMax: number) => pipe.transform(station({ kWhMin, kWhMax }));

    return { powerOf };
  }

  it('shows one value when every charger has the same power', () => {
    const { powerOf } = setup();

    expect(powerOf(22.2, 22.2)).toBe('22.2 kW');
  });

  it('shows a range when the chargers differ', () => {
    const { powerOf } = setup();

    expect(powerOf(22, 50)).toBe('22 – 50 kW');
  });
});

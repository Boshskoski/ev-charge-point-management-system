import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DEMO_STATIONS_CONFIG } from '@features/demo/constants/demo-stations-config.const';
import { DemoModeService } from './demo-mode.service';

describe('DemoModeService', () => {
  function setup(search: string) {
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { location: { search } } }],
    });
    return { demoMode: TestBed.inject(DemoModeService) };
  }

  it('reads the number of demo stations from the URL', () => {
    const { demoMode } = setup('?station=3&demo=5000');

    expect(demoMode.stationCount).toBe(5000);
  });

  it('keeps the demo param in every URL the app writes', () => {
    const { demoMode } = setup('?station=3&demo=5000');

    expect(demoMode.queryParams).toEqual({ demo: 5000 });
  });

  it('uses the default number of stations without the param, and keeps it out of the URL', () => {
    const { demoMode } = setup('?station=3');

    expect(demoMode.stationCount).toBe(DEMO_STATIONS_CONFIG.defaultCount);
    expect(demoMode.queryParams).toEqual({});
  });

  it('turns the demo off with demo=0, and keeps demo=0 in the URL', () => {
    const { demoMode } = setup('?demo=0');

    expect(demoMode.stationCount).toBeUndefined();
    expect(demoMode.queryParams).toEqual({ demo: 0 });
  });

  it.each(['-5', '1.5', '1e4', 'abc', ''])(
    'uses the default number of stations for demo=%s',
    (value) => {
      const { demoMode } = setup(`?demo=${value}`);

      expect(demoMode.stationCount).toBe(DEMO_STATIONS_CONFIG.defaultCount);
      expect(demoMode.queryParams).toEqual({});
    },
  );

  it('caps the number of stations, so a typo cannot freeze the tab', () => {
    const { demoMode } = setup('?demo=99999999');

    expect(demoMode.stationCount).toBe(DEMO_STATIONS_CONFIG.maxCount);
  });
});

import { DOCUMENT, inject, Service } from '@angular/core';
import { Params } from '@angular/router';
import { DEMO_STATIONS_CONFIG } from '@features/demo/constants/demo-stations-config.const';

@Service()
export class DemoModeService {
  private static readonly COUNT_PATTERN = /^\d+$/;

  private readonly urlCount = this.parseCount(
    new URLSearchParams(inject(DOCUMENT).location.search).get(DEMO_STATIONS_CONFIG.queryParam),
  );

  readonly stationCount: number | undefined =
    this.urlCount === undefined ? DEMO_STATIONS_CONFIG.defaultCount : this.urlCount || undefined;
  readonly queryParams: Params =
    this.urlCount === undefined ? {} : { [DEMO_STATIONS_CONFIG.queryParam]: this.urlCount };

  private parseCount(value: string | null): number | undefined {
    if (!value || !DemoModeService.COUNT_PATTERN.test(value)) {
      return undefined;
    }
    return Math.min(Number(value), DEMO_STATIONS_CONFIG.maxCount);
  }
}

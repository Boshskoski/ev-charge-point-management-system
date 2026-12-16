import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiEnvelope } from '@core/models/dto/api-envelope.dto';
import { StationDto } from '@core/models/dto/station/station.dto';
import { StationsApiService } from '@core/services/stations-api.service';
import { stationDto } from '@core/testing/station.fixtures';
import { DemoModeService } from '@features/demo/services/demo-mode.service';
import { demoStationsInterceptor } from './demo-stations.interceptor';

describe('demoStationsInterceptor', () => {
  const oneStation: ApiEnvelope<readonly StationDto[]> = { result: [stationDto()] };
  const otherUrl = `${StationsApiService.URL}/other`;

  function setup({ demoStationCount }: { demoStationCount: number | undefined }) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([demoStationsInterceptor])),
        provideHttpClientTesting(),
        { provide: DemoModeService, useValue: { stationCount: demoStationCount } },
      ],
    });
    const http = TestBed.inject(HttpClient);
    const backend = TestBed.inject(HttpTestingController);
    onTestFinished(() => backend.verify());

    function responseOf(url: string): ApiEnvelope<readonly StationDto[]> | undefined {
      const received = vi.fn<(body: ApiEnvelope<readonly StationDto[]>) => void>();
      http.get<ApiEnvelope<readonly StationDto[]>>(url).subscribe(received);
      backend.expectOne(url).flush(oneStation);
      return received.mock.lastCall?.[0];
    }

    return { responseOf };
  }

  it('fills the stations response up to the demo count', () => {
    const { responseOf } = setup({ demoStationCount: 25 });

    expect(responseOf(StationsApiService.URL)?.result).toHaveLength(25);
  });

  it('leaves the stations response alone outside demo mode', () => {
    const { responseOf } = setup({ demoStationCount: undefined });

    expect(responseOf(StationsApiService.URL)).toEqual(oneStation);
  });

  it('leaves every other request alone in demo mode', () => {
    const { responseOf } = setup({ demoStationCount: 25 });

    expect(responseOf(otherUrl)).toEqual(oneStation);
  });
});

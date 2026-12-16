import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Station } from '@core/models/ui/station/station.ui';
import { stationDto } from '@core/testing/station.fixtures';
import { StationsApiService } from './stations-api.service';

describe('StationsApiService', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(StationsApiService);
    const http = TestBed.inject(HttpTestingController);
    onTestFinished(() => http.verify());

    return { api, http };
  }

  it('requests the stations with a GET to the stations endpoint', () => {
    const { api, http } = setup();
    api.getStations().subscribe();

    const request = http.expectOne('mock/stations.json');

    expect(request.request.method).toBe('GET');
    request.flush({ result: [] });
  });

  it('returns the stations of the response as UI models', () => {
    const { api, http } = setup();
    const received = vi.fn<(stations: readonly Station[]) => void>();
    api.getStations().subscribe(received);

    http.expectOne(StationsApiService.URL).flush({ result: [stationDto({ id: 7 })] });

    expect(received.mock.lastCall?.[0].map((station) => station.chargingStationId)).toEqual([7]);
  });

  it('reports a failed request as an error', () => {
    const { api, http } = setup();
    const failed = vi.fn();
    api.getStations().subscribe({ error: failed });

    http.expectOne(StationsApiService.URL).flush(null, { status: 500, statusText: 'Server Error' });

    expect(failed).toHaveBeenCalledOnce();
  });
});

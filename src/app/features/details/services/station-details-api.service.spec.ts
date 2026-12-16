import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { stationDetailsDto } from '@features/details/testing/station-details.fixtures';
import { StationDetailsApiService } from './station-details-api.service';

describe('StationDetailsApiService', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(StationDetailsApiService);
    const http = TestBed.inject(HttpTestingController);
    onTestFinished(() => http.verify());
    const detailsRequest = () =>
      http.expectOne((request) => request.url === StationDetailsApiService.URL);

    return { api, detailsRequest };
  }

  it('requests the details of the station with a GET and its id', () => {
    const { api, detailsRequest } = setup();
    api.getStationDetails(31984).subscribe();

    const request = detailsRequest();

    expect(request.request.url).toBe('mock/station-details.json');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('id')).toBe('31984');
    request.flush({ result: stationDetailsDto() });
  });

  it('returns the details of the response as a UI model', () => {
    const { api, detailsRequest } = setup();
    const received = vi.fn();
    api.getStationDetails(31984).subscribe(received);

    detailsRequest().flush({ result: stationDetailsDto() });

    expect(received).toHaveBeenCalledWith(
      expect.objectContaining({ ownedByCompanyName: 'Example Charging AS' }),
    );
  });

  it('reports a failed request as an error', () => {
    const { api, detailsRequest } = setup();
    const failed = vi.fn();
    api.getStationDetails(1).subscribe({ error: failed });

    detailsRequest().flush(null, { status: 500, statusText: 'Server Error' });

    expect(failed).toHaveBeenCalledOnce();
  });
});

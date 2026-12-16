import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ADDRESS_SEARCH_CONFIG } from '@features/search/constants/address-search-config.const';
import { geocodedPlace, nominatimPlaceDto } from '@features/search/testing/search.fixtures';
import { GeocodingApiService } from './geocoding-api.service';

describe('GeocodingApiService', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(GeocodingApiService);
    const http = TestBed.inject(HttpTestingController);
    onTestFinished(() => http.verify());
    const geocoderRequest = () =>
      http.expectOne((request) => request.url === GeocodingApiService.URL);

    return { api, geocoderRequest };
  }

  it('asks Nominatim with a GET for the address', () => {
    const { api, geocoderRequest } = setup();
    api.search('karl johans').subscribe();

    const { request } = geocoderRequest();

    expect(request.url).toBe('https://nominatim.openstreetmap.org/search');
    expect(request.method).toBe('GET');
    expect(request.params.get('q')).toBe('karl johans');
  });

  it('asks for JSON and at most the configured number of places', () => {
    const { api, geocoderRequest } = setup();
    api.search('karl johans').subscribe();

    const { request } = geocoderRequest();

    expect(request.params.get('format')).toBe('jsonv2');
    expect(request.params.get('limit')).toBe(String(ADDRESS_SEARCH_CONFIG.maxResults));
  });

  it('returns the places of the response as UI models', () => {
    const { api, geocoderRequest } = setup();
    const received = vi.fn();
    api.search('karl johans').subscribe(received);

    geocoderRequest().flush([nominatimPlaceDto()]);

    expect(received).toHaveBeenCalledExactlyOnceWith([geocodedPlace()]);
  });

  it('returns an empty list when nothing matches', () => {
    const { api, geocoderRequest } = setup();
    const received = vi.fn();
    api.search('zzzzzz').subscribe(received);

    geocoderRequest().flush([]);

    expect(received).toHaveBeenCalledExactlyOnceWith([]);
  });

  it('reports a failed request as an error', () => {
    const { api, geocoderRequest } = setup();
    const failed = vi.fn();
    api.search('oslo').subscribe({ error: failed });

    geocoderRequest().flush(null, { status: 429, statusText: 'Too Many Requests' });

    expect(failed).toHaveBeenCalledOnce();
  });
});

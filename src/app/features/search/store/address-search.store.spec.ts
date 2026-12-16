import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NominatimPlaceDto } from '@features/search/models/dto/nominatim-place.dto';
import { GeocodingApiService } from '@features/search/services/geocoding-api.service';
import { geocodedPlace, nominatimPlaceDto } from '@features/search/testing/search.fixtures';
import { AddressSearchStore } from './address-search.store';

describe('AddressSearchStore', () => {
  const karlJohan = nominatimPlaceDto();
  const bergen = nominatimPlaceDto({ place_id: 5, display_name: 'Bergen, Norway' });

  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const store = TestBed.inject(AddressSearchStore);
    const backend = TestBed.inject(HttpTestingController);
    onTestFinished(() => backend.verify());

    const geocoderRequests = () =>
      backend.match((request) => request.url === GeocodingApiService.URL);

    async function settled(): Promise<void> {
      TestBed.tick();
      await Promise.resolve();
      TestBed.tick();
    }

    async function type(text: string): Promise<void> {
      store.search(text);
      await settled();
    }

    async function geocoderAnswers(places: NominatimPlaceDto[]): Promise<void> {
      const [request] = geocoderRequests().filter((candidate) => !candidate.cancelled);
      request.flush(places);
      await settled();
    }

    async function geocoderFails(): Promise<void> {
      const [request] = geocoderRequests();
      request.flush(null, { status: 500, statusText: 'Server Error' });
      await settled();
    }

    async function searchFor(text: string, places: NominatimPlaceDto[]): Promise<void> {
      await type(text);
      await geocoderAnswers(places);
    }

    return {
      store,
      backend,
      geocoderRequests,
      settled,
      type,
      geocoderAnswers,
      geocoderFails,
      searchFor,
    };
  }

  describe('searching', () => {
    it('does not search for less than three characters', async () => {
      const { store, type, geocoderRequests } = setup();

      await type('os');

      expect(store.status()).toBe('idle');
      expect(store.panelOpen()).toBe(false);
      expect(geocoderRequests()).toHaveLength(0);
    });

    it('searches for the trimmed text and opens the results', async () => {
      const { store, type, geocoderRequests } = setup();

      await type('  oslo  ');

      expect(store.status()).toBe('loading');
      expect(store.panelOpen()).toBe(true);
      expect(geocoderRequests()[0].request.params.get('q')).toBe('oslo');
    });

    it('shows the places the geocoder finds', async () => {
      const { store, searchFor } = setup();

      await searchFor('karl', [karlJohan]);

      expect(store.status()).toBe('resolved');
      expect(store.results()).toEqual([geocodedPlace()]);
    });

    it('shows an empty result when nothing matches', async () => {
      const { store, searchFor } = setup();

      await searchFor('nowhere', []);

      expect(store.status()).toBe('resolved');
      expect(store.results()).toEqual([]);
    });

    it('shows an error when the geocoder fails', async () => {
      const { store, type, geocoderFails } = setup();
      await type('oslo');

      await geocoderFails();

      expect(store.status()).toBe('error');
    });

    it('asks the geocoder again on retry', async () => {
      const { store, type, geocoderFails, geocoderRequests, settled } = setup();
      await type('oslo');
      await geocoderFails();

      store.retry();
      await settled();

      expect(geocoderRequests()).toHaveLength(1);
    });

    it('cancels the running search when the text changes', async () => {
      const { type, geocoderRequests } = setup();
      await type('oslo');
      const [osloRequest] = geocoderRequests();

      await type('bergen');

      expect(osloRequest.cancelled).toBe(true);
      expect(geocoderRequests().map((request) => request.request.params.get('q'))).toEqual([
        'bergen',
      ]);
    });
  });

  describe('picking a place', () => {
    it('selects the place, writes its name into the search box and closes the results', async () => {
      const { store, searchFor } = setup();
      await searchFor('karl', [karlJohan]);

      store.select(geocodedPlace());

      expect(store.selectedPlace()).toEqual(geocodedPlace());
      expect(store.query()).toBe(geocodedPlace().displayName);
      expect(store.panelOpen()).toBe(false);
    });

    it('does not search again for the name of the picked place', async () => {
      const { store, searchFor, settled, geocoderRequests } = setup();
      await searchFor('karl', [karlJohan]);

      store.select(geocodedPlace());
      await settled();

      expect(geocoderRequests()).toHaveLength(0);
    });

    it('gives every pick a new object, so picking the same place again still moves the map', () => {
      const { store } = setup();
      store.select(geocodedPlace());
      const firstPick = store.selectedPlace();

      store.select(geocodedPlace());

      expect(store.selectedPlace()).not.toBe(firstPick);
    });

    it('forgets the text, the results and the picked place when cleared', async () => {
      const { store, searchFor, settled } = setup();
      await searchFor('oslo', [karlJohan]);
      store.select(geocodedPlace());

      store.clear();
      await settled();

      expect(store.query()).toBe('');
      expect(store.selectedPlace()).toBeUndefined();
      expect(store.status()).toBe('idle');
      expect(store.results()).toEqual([]);
    });
  });

  describe('pressing Enter', () => {
    it('picks the first result at once when the text was already searched', async () => {
      const { store, searchFor, settled, geocoderRequests } = setup();
      await searchFor('oslo', [karlJohan, bergen]);

      store.submit(' oslo ');
      await settled();

      expect(store.selectedPlace()).toEqual(geocodedPlace());
      expect(store.panelOpen()).toBe(false);
      expect(geocoderRequests()).toHaveLength(0);
    });

    it('searches new text right away and picks its first result', async () => {
      const { store, searchFor, settled, geocoderRequests } = setup();
      await searchFor('oslo', [karlJohan]);

      store.submit('bergen');
      await settled();
      const [bergenRequest] = geocoderRequests();
      bergenRequest.flush([bergen]);
      await settled();

      expect(bergenRequest.request.params.get('q')).toBe('bergen');

      expect(store.selectedPlace()?.placeId).toBe(5);
      expect(store.query()).toBe('Bergen, Norway');
    });

    it('picks the first result of a search that is still running once it arrives', async () => {
      const { store, type, settled, geocoderAnswers } = setup();
      await type('oslo');

      store.submit('oslo');
      await settled();
      expect(store.selectedPlace()).toBeUndefined();
      await geocoderAnswers([karlJohan]);

      expect(store.selectedPlace()).toEqual(geocodedPlace());
    });
  });

  describe('opening the results again', () => {
    it('stays closed when nothing was searched', () => {
      const { store } = setup();

      store.reopen();

      expect(store.panelOpen()).toBe(false);
    });

    it('opens again when there is a search to show', async () => {
      const { store, searchFor } = setup();
      await searchFor('oslo', [karlJohan]);
      store.closePanel();

      store.reopen();

      expect(store.panelOpen()).toBe(true);
    });

    it('stays closed while the search box shows the picked place', async () => {
      const { store, searchFor } = setup();
      await searchFor('karl', [karlJohan]);
      store.select(geocodedPlace());

      store.reopen();

      expect(store.panelOpen()).toBe(false);
    });

    it('opens again once the text of the picked place is edited', async () => {
      const { store, searchFor } = setup();
      await searchFor('karl', [karlJohan]);
      store.select(geocodedPlace());
      await searchFor(`${geocodedPlace().displayName} 1`, []);
      store.closePanel();

      store.reopen();

      expect(store.panelOpen()).toBe(true);
    });
  });

  describe('searching for a link', () => {
    it('shows the text in the search box while it searches, without opening the results', async () => {
      const { store, settled, geocoderAnswers } = setup();

      store.searchAndSelectFirst('karl johan');
      await settled();
      expect(store.query()).toBe('karl johan');
      expect(store.panelOpen()).toBe(false);

      await geocoderAnswers([karlJohan]);
    });

    it('picks the first result, without opening the results', async () => {
      const { store, settled, geocoderAnswers } = setup();

      store.searchAndSelectFirst('karl johan');
      await settled();
      await geocoderAnswers([karlJohan, bergen]);

      expect(store.selectedPlace()).toEqual(geocodedPlace());
      expect(store.query()).toBe(geocodedPlace().displayName);
      expect(store.panelOpen()).toBe(false);
    });

    it('opens the empty results when nothing matches', async () => {
      const { store, settled, geocoderAnswers } = setup();

      store.searchAndSelectFirst('nowhere');
      await settled();
      await geocoderAnswers([]);

      expect(store.selectedPlace()).toBeUndefined();
      expect(store.results()).toEqual([]);
      expect(store.panelOpen()).toBe(true);
    });

    it('opens the results with the error when the geocoder fails', async () => {
      const { store, settled, geocoderFails } = setup();

      store.searchAndSelectFirst('oslo');
      await settled();
      await geocoderFails();

      expect(store.status()).toBe('error');
      expect(store.panelOpen()).toBe(true);
    });

    it('does not pick a place for the user once they type something else', async () => {
      const { store, settled, type, geocoderAnswers } = setup();
      store.searchAndSelectFirst('oslo');
      await settled();

      await type('bergen');
      await geocoderAnswers([bergen]);

      expect(store.selectedPlace()).toBeUndefined();
      expect(store.panelOpen()).toBe(true);
    });

    it('writes a text that is too short into the search box without searching', async () => {
      const { store, settled, geocoderRequests } = setup();

      store.searchAndSelectFirst('os');
      await settled();

      expect(store.query()).toBe('os');
      expect(store.status()).toBe('idle');
      expect(geocoderRequests()).toHaveLength(0);
    });
  });
});

import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { StationDetails } from '@features/details/models/ui/station-details.ui';
import { StationDetailsApiService } from '@features/details/services/station-details-api.service';
import { stationDetails } from '@features/details/testing/station-details.fixtures';
import { StationDetailsStore } from './station-details.store';

describe('StationDetailsStore', () => {
  const ullernDetails = stationDetails({ ownedByCompanyName: 'Ullern AS' });
  const majorstuaDetails = stationDetails({ ownedByCompanyName: 'Majorstua AS' });

  class FakeStationDetailsApi {
    private readonly requests = new Map<number, Subject<StationDetails>>();

    readonly getStationDetails = vi.fn((id: number) => {
      const request = new Subject<StationDetails>();
      this.requests.set(id, request);
      return request;
    });

    answer(id: number, details: StationDetails): void {
      this.requests.get(id)?.next(details);
      this.requests.get(id)?.complete();
    }

    fail(id: number): void {
      this.requests.get(id)?.error(new Error('Server Error'));
    }
  }

  function setup() {
    const api = new FakeStationDetailsApi();
    TestBed.configureTestingModule({
      providers: [{ provide: StationDetailsApiService, useValue: api }],
    });
    const store = TestBed.inject(StationDetailsStore);
    const settled = () => TestBed.inject(ApplicationRef).whenStable();

    function select(id: number): void {
      store.selectStation(id);
      TestBed.tick();
    }

    async function showDetails(id: number, details: StationDetails): Promise<void> {
      select(id);
      api.answer(id, details);
      await settled();
    }

    return { store, api, select, showDetails, settled };
  }

  describe('selection', () => {
    it('requests nothing while no station is selected', async () => {
      const { store, api, settled } = setup();

      await settled();

      expect(api.getStationDetails).not.toHaveBeenCalled();
      expect(store.status()).toBe('idle');
      expect(store.details()).toBeUndefined();
    });

    it('requests the details of the selected station', () => {
      const { store, api, select } = setup();

      select(1);

      expect(store.selectedStationId()).toBe(1);
      expect(api.getStationDetails).toHaveBeenCalledExactlyOnceWith(1);
    });

    it('forgets the station when the selection is cleared', async () => {
      const { store, showDetails, settled } = setup();
      await showDetails(1, ullernDetails);

      store.clearSelection();
      await settled();

      expect(store.selectedStationId()).toBeUndefined();
      expect(store.status()).toBe('idle');
    });
  });

  describe('loading', () => {
    it('is loading, with no details, while the request runs', () => {
      const { store, select } = setup();

      select(1);

      expect(store.status()).toBe('loading');
      expect(store.details()).toBeUndefined();
    });

    it('shows the details once they arrive', async () => {
      const { store, showDetails } = setup();

      await showDetails(1, ullernDetails);

      expect(store.status()).toBe('resolved');
      expect(store.details()).toBe(ullernDetails);
    });

    it('shows an error, with no details, when the request fails', async () => {
      const { store, api, select, settled } = setup();
      select(1);

      api.fail(1);
      await settled();

      expect(store.status()).toBe('error');
      expect(store.details()).toBeUndefined();
    });

    it('requests the details again on reload after an error', async () => {
      const { store, api, select, settled } = setup();
      select(1);
      api.fail(1);
      await settled();

      store.reload();
      TestBed.tick();
      api.answer(1, ullernDetails);
      await settled();

      expect(store.status()).toBe('resolved');
      expect(store.details()).toBe(ullernDetails);
    });

    it('does not show the details of the previous station while the next one loads', async () => {
      const { store, select, showDetails } = setup();
      await showDetails(1, ullernDetails);

      select(2);

      expect(store.status()).toBe('loading');
      expect(store.details()).toBeUndefined();
    });
  });

  describe('cache', () => {
    it('shows the details of a station seen before at once', async () => {
      const { store, select, showDetails } = setup();
      await showDetails(1, ullernDetails);
      await showDetails(2, majorstuaDetails);

      select(1);

      expect(store.status()).toBe('resolved');
      expect(store.details()).toBe(ullernDetails);
    });

    it('still asks the API, and shows the fresh details when they arrive', async () => {
      const { store, showDetails } = setup();
      await showDetails(1, ullernDetails);
      await showDetails(2, majorstuaDetails);
      const refreshed = stationDetails({ ownedByCompanyName: 'Ullern Renamed AS' });

      await showDetails(1, refreshed);

      expect(store.details()).toBe(refreshed);
    });

    it('keeps showing the cached details when the refresh fails', async () => {
      const { store, api, select, showDetails, settled } = setup();
      await showDetails(1, ullernDetails);
      await showDetails(2, majorstuaDetails);

      select(1);
      api.fail(1);
      await settled();

      expect(store.status()).toBe('resolved');
      expect(store.details()).toBe(ullernDetails);
    });
  });

  describe('what the details card shows', () => {
    it('shows nothing until the first station has its details', () => {
      const { store, select } = setup();

      select(1);

      expect(store.presented()).toBeUndefined();
    });

    it('shows the station once its details arrive', async () => {
      const { store, showDetails } = setup();

      await showDetails(1, ullernDetails);

      expect(store.presented()).toEqual({
        stationId: 1,
        details: ullernDetails,
        status: 'resolved',
      });
    });

    it('keeps showing the previous station until the next one is ready', async () => {
      const { store, select, showDetails } = setup();
      await showDetails(1, ullernDetails);
      expect(store.presented()?.stationId).toBe(1);

      select(2);
      expect(store.presented()?.stationId).toBe(1);

      await showDetails(2, majorstuaDetails);
      expect(store.presented()?.stationId).toBe(2);
    });

    it('shows the station without details, as an error, when its details fail', async () => {
      const { store, api, select, showDetails, settled } = setup();
      await showDetails(1, ullernDetails);

      select(2);
      api.fail(2);
      await settled();

      expect(store.presented()).toEqual({ stationId: 2, details: undefined, status: 'error' });
    });

    it('shows a station seen before at once', async () => {
      const { store, select, showDetails } = setup();
      await showDetails(1, ullernDetails);
      await showDetails(2, majorstuaDetails);

      select(1);

      expect(store.presented()).toEqual({
        stationId: 1,
        details: ullernDetails,
        status: 'resolved',
      });
    });

    it('shows nothing once the selection is cleared', async () => {
      const { store, showDetails } = setup();
      await showDetails(1, ullernDetails);

      store.clearSelection();

      expect(store.presented()).toBeUndefined();
    });
  });
});

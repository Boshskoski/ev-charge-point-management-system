import { TestBed } from '@angular/core/testing';
import { FavoriteConnector } from '@features/favorites/models/ui/favorite-connector.ui';
import { FavoritesStore } from './favorites.store';

describe('FavoritesStore', () => {
  const key = 'stations.favorites.v2';
  const aura: FavoriteConnector = { id: 5, name: 'Aura 1' };

  function setup({ saved }: { saved?: object } = {}) {
    onTestFinished(() => localStorage.removeItem(key));
    if (saved) localStorage.setItem(key, JSON.stringify(saved));
    const store = TestBed.inject(FavoritesStore);
    const savedFavorites = () => JSON.parse(localStorage.getItem(key)!);

    return { store, savedFavorites };
  }

  describe('stations', () => {
    it('starts without favorites', () => {
      const { store } = setup();

      expect(store.favorites()).toEqual({ stations: [] });
      expect(store.count()).toBe(0);
    });

    it('adds stations in the order they were hearted', () => {
      const { store } = setup();

      store.toggleStation(7);
      store.toggleStation(9);

      expect(store.stationIds()).toEqual([7, 9]);
    });

    it('removes a station that is already a favorite', () => {
      const { store } = setup();
      store.toggleStation(7);
      store.toggleStation(9);

      store.toggleStation(7);

      expect(store.stationIds()).toEqual([9]);
    });

    it('removes the favorite connectors of a station together with the station', () => {
      const { store } = setup();
      store.toggleConnector(1, aura);

      store.toggleStation(1);

      expect(store.favorites()).toEqual({ stations: [] });
    });
  });

  describe('connectors', () => {
    it('makes the station a favorite too when a connector is hearted', () => {
      const { store } = setup();

      store.toggleConnector(1, aura);

      expect(store.favorites()).toEqual({ stations: [{ stationId: 1, connectors: [aura] }] });
    });

    it('adds a connector to a station that is already a favorite, and keeps the order of the stations', () => {
      const { store } = setup();
      store.toggleStation(1);
      store.toggleStation(2);

      store.toggleConnector(1, aura);

      expect(store.favorites()).toEqual({
        stations: [
          { stationId: 1, connectors: [aura] },
          { stationId: 2, connectors: [] },
        ],
      });
    });

    it('keeps the station when its last favorite connector is removed', () => {
      const { store } = setup();
      store.toggleConnector(1, aura);

      store.toggleConnector(1, aura);

      expect(store.favorites()).toEqual({ stations: [{ stationId: 1, connectors: [] }] });
    });

    it('tells connectors with the same id apart by their station', () => {
      const { store } = setup();
      store.toggleConnector(1, aura);
      store.toggleConnector(2, aura);

      store.toggleConnector(1, aura);

      expect(store.favorites()).toEqual({
        stations: [
          { stationId: 1, connectors: [] },
          { stationId: 2, connectors: [aura] },
        ],
      });
    });

    it('lists the favorite connectors as charge points of their station', () => {
      const { store } = setup();

      store.toggleConnector(1, aura);

      expect(store.chargePoints()).toEqual([
        { chargingStationId: 1, chargePointId: 5, name: 'Aura 1' },
      ]);
    });
  });

  it('counts the favorite stations and connectors together', () => {
    const { store } = setup();

    store.toggleStation(2);
    store.toggleConnector(1, aura);

    expect(store.count()).toBe(3);
  });

  it('removes every favorite at once', () => {
    const { store } = setup();
    store.toggleStation(7);
    store.toggleConnector(9, aura);

    store.clearAll();

    expect(store.count()).toBe(0);
  });

  describe('saving', () => {
    it('saves the favorites after every change', () => {
      const { store, savedFavorites } = setup();

      store.toggleConnector(1, aura);
      store.toggleStation(2);

      expect(savedFavorites()).toEqual({
        stations: [
          { stationId: 1, connectors: [aura] },
          { stationId: 2, connectors: [] },
        ],
      });
    });

    it('saves an empty list when every favorite is removed', () => {
      const { store, savedFavorites } = setup();
      store.toggleStation(7);

      store.clearAll();

      expect(savedFavorites()).toEqual({ stations: [] });
    });

    it('starts with the valid favorites saved in an earlier session', () => {
      const { store } = setup({
        saved: { stations: [{ stationId: 4, connectors: [aura] }, { stationId: 'x' }] },
      });

      expect(store.favorites()).toEqual({ stations: [{ stationId: 4, connectors: [aura] }] });
    });
  });
});

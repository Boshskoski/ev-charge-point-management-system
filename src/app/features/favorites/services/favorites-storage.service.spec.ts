import { TestBed } from '@angular/core/testing';
import { Favorites } from '@features/favorites/models/ui/favorites.ui';
import { FavoritesStorageService } from './favorites-storage.service';

describe('FavoritesStorageService', () => {
  const key = 'stations.favorites.v2';
  const noFavorites: Favorites = { stations: [] };
  const auraFavorites: Favorites = {
    stations: [{ stationId: 3, connectors: [{ id: 9, name: 'Aura 1' }] }],
  };

  function setup() {
    onTestFinished(() => localStorage.removeItem(key));
    const storage = TestBed.inject(FavoritesStorageService);

    return { storage };
  }

  it('loads back the favorites it saved', () => {
    const { storage } = setup();

    storage.save(auraFavorites);

    expect(storage.load()).toEqual(auraFavorites);
  });

  it('saves the favorites under a versioned key', () => {
    const { storage } = setup();

    storage.save(auraFavorites);

    expect(JSON.parse(localStorage.getItem(key)!)).toEqual(auraFavorites);
  });

  it('loads no favorites when nothing was saved', () => {
    const { storage } = setup();

    expect(storage.load()).toEqual(noFavorites);
  });

  it('drops invalid stations it finds in the storage', () => {
    const { storage } = setup();

    localStorage.setItem(key, JSON.stringify({ stations: [{ stationId: 'x' }, { stationId: 4 }] }));

    expect(storage.load()).toEqual({ stations: [{ stationId: 4, connectors: [] }] });
  });

  it.each(['"text"', '42', 'null', '{broken'])(
    'loads no favorites when the storage holds %s',
    (stored) => {
      const { storage } = setup();

      vi.spyOn(console, 'error').mockReturnValue(undefined);
      localStorage.setItem(key, stored);

      expect(storage.load()).toEqual(noFavorites);
    },
  );
});

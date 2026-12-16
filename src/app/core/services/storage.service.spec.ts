import { TestBed } from '@angular/core/testing';
import { StorageKey } from '@core/types/storage-key.type';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  const key: StorageKey = 'stations.storage-spec.v1';

  function setup() {
    onTestFinished(() => localStorage.removeItem(key));
    const storage = TestBed.inject(StorageService);

    return { storage };
  }

  function silenceConsoleErrors() {
    return vi.spyOn(console, 'error').mockReturnValue(undefined);
  }

  it('reads back what it wrote', () => {
    const { storage } = setup();

    storage.write(key, { values: ['a', 1] });

    expect(storage.read(key)).toEqual({ values: ['a', 1] });
  });

  it('stores the value as JSON', () => {
    const { storage } = setup();

    storage.write(key, { values: ['a', 1] });

    expect(localStorage.getItem(key)).toBe('{"values":["a",1]}');
  });

  it('returns null when nothing was stored for the key', () => {
    const { storage } = setup();

    expect(storage.read(key)).toBeNull();
  });

  it('returns null instead of throwing for corrupted stored data', () => {
    const { storage } = setup();

    const consoleError = silenceConsoleErrors();
    localStorage.setItem(key, '{broken');

    expect(storage.read(key)).toBeNull();
    expect(consoleError).toHaveBeenCalled();
  });

  it('returns null when the browser blocks reading the storage', () => {
    const { storage } = setup();

    silenceConsoleErrors();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(storage.read(key)).toBeNull();
  });

  it('does not throw when the storage is full', () => {
    const { storage } = setup();

    const consoleError = silenceConsoleErrors();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() => storage.write(key, 'value')).not.toThrow();
    expect(consoleError).toHaveBeenCalled();
  });
});

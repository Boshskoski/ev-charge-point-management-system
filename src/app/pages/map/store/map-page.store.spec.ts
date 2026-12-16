import { TestBed } from '@angular/core/testing';
import { MapPageStore } from './map-page.store';

describe('MapPageStore', () => {
  function setup() {
    const store = TestBed.inject(MapPageStore);

    return { store };
  }

  it('starts with no panel open and nothing to focus', () => {
    const { store } = setup();

    expect(store.isPanelOpen('filters')).toBe(false);
    expect(store.isPanelOpen('favorites')).toBe(false);
    expect(store.focus()).toBeUndefined();
  });

  it('opens a panel', () => {
    const { store } = setup();

    store.openPanel('filters');

    expect(store.isPanelOpen('filters')).toBe(true);
  });

  it('keeps only one panel open at a time', () => {
    const { store } = setup();
    store.openPanel('filters');

    store.openPanel('favorites');

    expect(store.isPanelOpen('favorites')).toBe(true);
    expect(store.isPanelOpen('filters')).toBe(false);
  });

  it('closes the open panel', () => {
    const { store } = setup();
    store.openPanel('filters');

    store.closePanel();

    expect(store.isPanelOpen('filters')).toBe(false);
  });

  it('opens and closes a panel from its open state', () => {
    const { store } = setup();

    store.setPanelOpen('favorites', true);
    expect(store.isPanelOpen('favorites')).toBe(true);

    store.setPanelOpen('favorites', false);
    expect(store.isPanelOpen('favorites')).toBe(false);
  });

  it('ignores the late close of a panel that another panel already replaced', () => {
    const { store } = setup();
    store.openPanel('filters');
    store.openPanel('favorites');

    store.setPanelOpen('filters', false);

    expect(store.isPanelOpen('favorites')).toBe(true);
  });

  it('asks the map to focus a place', () => {
    const { store } = setup();

    store.focusOn({ latitude: 60.1, longitude: 11.2 });

    expect(store.focus()).toEqual({ latitude: 60.1, longitude: 11.2 });
  });

  it('makes a new request every time, so the map focuses the same place again', () => {
    const { store } = setup();
    store.focusOn({ latitude: 60.1, longitude: 11.2 });
    const firstRequest = store.focus();

    store.focusOn({ latitude: 60.1, longitude: 11.2 });

    expect(store.focus()).not.toBe(firstRequest);
  });
});

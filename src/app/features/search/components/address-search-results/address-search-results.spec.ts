import { ResourceStatus, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { ADDRESS_SEARCH_CONFIG } from '@features/search/constants/address-search-config.const';
import { GeocodedPlace } from '@features/search/models/ui/geocoded-place.ui';
import { AddressSearchStore } from '@features/search/store/address-search.store';
import { geocodedPlace } from '@features/search/testing/search.fixtures';
import { ViewportService } from '@shared/services/viewport.service';
import { nextEvent } from '@shared/testing/ionic.fixtures';
import { AddressSearchResults } from './address-search-results';

describe('AddressSearchResults', () => {
  const karlJohan = geocodedPlace();
  const storgata = geocodedPlace({ placeId: 2, name: 'Storgata', displayName: 'Storgata, Oslo' });

  interface Options {
    status?: ResourceStatus;
    results?: GeocodedPlace[];
    visibleBottom?: number;
  }

  function addSearchbarAt50px() {
    const searchbar = Object.assign(document.createElement('div'), {
      id: ADDRESS_SEARCH_CONFIG.searchbarId,
    });
    searchbar.style.cssText = 'position: fixed; top: 0; left: 0; width: 300px; height: 50px';
    const input = searchbar.appendChild(document.createElement('input'));
    const anchor = Object.assign(document.createElement('div'), {
      id: ADDRESS_SEARCH_CONFIG.triggerId,
    });
    anchor.style.cssText = 'position: fixed; top: 50px; left: 0; width: 300px; height: 0';
    document.body.append(searchbar, anchor);
    onTestFinished(() => {
      searchbar.remove();
      anchor.remove();
    });
    return { searchbar, input };
  }

  async function setup({ status = 'loading', results = [], visibleBottom = 900 }: Options = {}) {
    const { searchbar, input } = addSearchbarAt50px();
    const panelOpen = signal(false);
    const searchStore = {
      status: signal(status),
      results: signal(results),
      panelOpen,
      select: vi.fn(),
      retry: vi.fn(),
      closePanel: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ animated: false }),
        { provide: ViewportService, useValue: { visibleBottom: signal(visibleBottom) } },
        { provide: AddressSearchStore, useValue: searchStore },
      ],
    });
    const fixture = TestBed.createComponent(AddressSearchResults);
    await fixture.whenStable();

    const popover = (fixture.nativeElement as HTMLElement).querySelector('ion-popover')!;
    onTestFinished(() => popover.remove());
    input.focus();
    const presented = nextEvent(popover, 'didPresent');
    panelOpen.set(true);
    await presented;
    await fixture.whenStable();

    const text = () => popover.textContent?.replace(/\s+/g, ' ');
    const maxHeight = () => popover.style.getPropertyValue('--max-height');
    const places = () => Array.from(popover.querySelectorAll<HTMLIonItemElement>('ion-item'));

    async function closeBy(action: () => unknown): Promise<void> {
      const dismissed = nextEvent(popover, 'didDismiss');
      await action();
      await dismissed;
    }

    return { popover, searchbar, input, panelOpen, text, maxHeight, places, closeBy, searchStore };
  }

  describe('placement', () => {
    it('opens under the searchbar', async () => {
      const { popover } = await setup();

      expect(popover.trigger).toBe(ADDRESS_SEARCH_CONFIG.triggerId);
      expect(popover.side).toBe('bottom');
    });

    it('keeps the map visible and usable behind it', async () => {
      const { popover } = await setup();

      expect(popover.showBackdrop).toBe(false);
      expect(popover.focusTrap).toBe(false);
      expect(popover.getAttribute('aria-modal')).toBe('false');
    });

    it('keeps the cursor in the searchbar when it opens, so the user can go on typing', async () => {
      const { input } = await setup();

      expect(document.activeElement).toBe(input);
    });
  });

  describe('height', () => {
    it('is at most 360px tall', async () => {
      const { maxHeight } = await setup({ visibleBottom: 900 });

      expect(maxHeight()).toBe('360px');
    });

    it('fits in the room the on-screen keyboard leaves under the searchbar', async () => {
      const { maxHeight } = await setup({ visibleBottom: 300 });

      expect(maxHeight()).toBe('242px');
    });

    it('keeps room for a few results when the keyboard leaves almost none', async () => {
      const { maxHeight } = await setup({ visibleBottom: 100 });

      expect(maxHeight()).toBe('120px');
    });
  });

  describe('content', () => {
    it('says it is searching while the request runs', async () => {
      const { text } = await setup({ status: 'loading' });

      expect(text()).toContain('Searching…');
    });

    it('says so when no address matches', async () => {
      const { text } = await setup({ status: 'resolved', results: [] });

      expect(text()).toContain('No address found.');
    });

    it('shows an error when the search fails', async () => {
      const { text } = await setup({ status: 'error' });

      expect(text()).toContain('Could not search addresses.');
    });

    it('searches again when Retry is pressed', async () => {
      const { popover, searchStore } = await setup({ status: 'error' });

      popover.querySelector<HTMLIonButtonElement>('ion-button')!.click();

      expect(searchStore.retry).toHaveBeenCalledOnce();
    });

    it('lists the addresses that were found', async () => {
      const { places } = await setup({ status: 'resolved', results: [karlJohan, storgata] });

      expect(places()).toHaveLength(2);
      expect(places()[0].textContent).toContain('Karl Johans gate');
    });

    it('selects the address that is clicked', async () => {
      const { places, searchStore } = await setup({
        status: 'resolved',
        results: [karlJohan, storgata],
      });

      places()[1].click();

      expect(searchStore.select).toHaveBeenCalledExactlyOnceWith(storgata);
    });
  });

  describe('closing', () => {
    it('stays closed on a click on the searchbar while the store keeps it closed', async () => {
      const { popover, searchbar, panelOpen, closeBy } = await setup();
      await closeBy(() => panelOpen.set(false));

      searchbar.click();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(popover.classList).toContain('overlay-hidden');
    });

    it('tells the store when Ionic dismisses it', async () => {
      const { popover, closeBy, searchStore } = await setup();

      await closeBy(() => popover.dismiss());

      expect(searchStore.closePanel).toHaveBeenCalled();
    });

    it('closes when the window is resized', async () => {
      const { closeBy, searchStore } = await setup();

      await closeBy(() => window.dispatchEvent(new Event('resize')));

      expect(searchStore.closePanel).toHaveBeenCalled();
    });
  });
});

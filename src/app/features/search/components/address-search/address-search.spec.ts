import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { ADDRESS_SEARCH_CONFIG } from '@features/search/constants/address-search-config.const';
import { AddressSearchStore } from '@features/search/store/address-search.store';
import { AddressSearch } from './address-search';

describe('AddressSearch', () => {
  async function setup({ compact = false } = {}) {
    const searchStore = {
      query: signal(''),
      search: vi.fn(),
      submit: vi.fn(),
      clear: vi.fn(),
      reopen: vi.fn(),
      closePanel: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [provideIonicAngular({}), { provide: AddressSearchStore, useValue: searchStore }],
    });
    const fixture = TestBed.createComponent(AddressSearch);
    fixture.componentRef.setInput('compact', compact);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const searchbar = host.querySelector('ion-searchbar')!;
    const at = <T extends Event>(event: T, timeStamp: number): T =>
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });

    const typeDebounced = (value: string | null, typedAt?: number) =>
      searchbar.dispatchEvent(
        new CustomEvent('ionInput', {
          detail: {
            value,
            event: typedAt === undefined ? undefined : at(new Event('input'), typedAt),
          },
        }),
      );

    function pressEnter(text: string, pressedAt = 100): void {
      searchbar.value = text;
      searchbar.dispatchEvent(at(new KeyboardEvent('keydown', { key: 'Enter' }), pressedAt));
    }

    const press = (key: string) => searchbar.dispatchEvent(new KeyboardEvent('keydown', { key }));

    return { host, searchbar, typeDebounced, pressEnter, press, searchStore };
  }

  describe('layout', () => {
    it('keeps the padding of its own toolbar row by default', async () => {
      const { host } = await setup();

      expect(host.classList).not.toContain('address-search--compact');
    });

    it('drops the toolbar row padding when it is compact', async () => {
      const { host } = await setup({ compact: true });

      expect(host.classList).toContain('address-search--compact');
    });

    it('anchors the results under the searchbar with its own element, so a click on the field does not toggle them', async () => {
      const { host, searchbar } = await setup();

      const anchor = host.querySelector(`#${ADDRESS_SEARCH_CONFIG.triggerId}`);

      expect(anchor?.previousElementSibling).toBe(searchbar);
      expect(searchbar.id).toBe(ADDRESS_SEARCH_CONFIG.searchbarId);
    });
  });

  describe('typing', () => {
    it('searches for the typed text', async () => {
      const { typeDebounced, searchStore } = await setup();

      typeDebounced('oslo');

      expect(searchStore.search).toHaveBeenCalledExactlyOnceWith('oslo');
    });

    it('searches for an empty text when the field is emptied', async () => {
      const { typeDebounced, searchStore } = await setup();

      typeDebounced(null);

      expect(searchStore.search).toHaveBeenCalledExactlyOnceWith('');
    });

    it('clears the search with the clear button of the field', async () => {
      const { searchbar, searchStore } = await setup();

      searchbar.dispatchEvent(new CustomEvent('ionClear'));

      expect(searchStore.clear).toHaveBeenCalledOnce();
    });
  });

  describe('pressing Enter', () => {
    it('submits the current text without waiting for the debounce', async () => {
      const { pressEnter, searchStore } = await setup();

      pressEnter('bergen');

      expect(searchStore.submit).toHaveBeenCalledExactlyOnceWith('bergen');
    });

    it('ignores the late debounced input of text that Enter already submitted', async () => {
      const { pressEnter, typeDebounced, searchStore } = await setup();

      pressEnter('bergen', 100);
      typeDebounced('bergen', 50);

      expect(searchStore.search).not.toHaveBeenCalled();
    });

    it('searches again for text typed after Enter', async () => {
      const { pressEnter, typeDebounced, searchStore } = await setup();

      pressEnter('bergen', 100);
      typeDebounced('bergen 5', 150);

      expect(searchStore.search).toHaveBeenCalledExactlyOnceWith('bergen 5');
    });
  });

  describe('the results', () => {
    it('opens them again when the field is clicked', async () => {
      const { searchbar, searchStore } = await setup();

      searchbar.click();

      expect(searchStore.reopen).toHaveBeenCalled();
    });

    it('closes them on Escape', async () => {
      const { press, searchStore } = await setup();

      press('Escape');

      expect(searchStore.closePanel).toHaveBeenCalledOnce();
    });
  });
});

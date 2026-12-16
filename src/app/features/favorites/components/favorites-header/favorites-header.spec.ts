import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { FavoritesStore } from '@features/favorites/store/favorites.store';
import { nextEvent } from '@shared/testing/ionic.fixtures';
import { FavoritesHeader } from './favorites-header';

describe('FavoritesHeader', () => {
  async function setup({ favoriteStationIds = [] as number[] } = {}) {
    const saved = favoriteStationIds.map((stationId) => ({ stationId, connectors: [] }));
    onTestFinished(() => localStorage.removeItem('stations.favorites.v2'));
    localStorage.setItem('stations.favorites.v2', JSON.stringify({ stations: saved }));
    TestBed.configureTestingModule({ providers: [provideIonicAngular({ animated: false })] });
    const favoritesStore = TestBed.inject(FavoritesStore);
    const fixture = TestBed.createComponent(FavoritesHeader);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const confirmation = element.querySelector('ion-alert')!;
    onTestFinished(() => confirmation.remove());

    const title = () => element.querySelector('#favorites-title')?.textContent?.trim();
    const clearAllButton = () => element.querySelector<HTMLIonButtonElement>('.favorites-clear')!;

    async function pressClearAll(): Promise<void> {
      const presented = nextEvent(confirmation, 'didPresent');
      clearAllButton().click();
      await presented;
    }

    async function answer(text: 'Remove all' | 'Cancel'): Promise<void> {
      const dismissed = nextEvent(confirmation, 'didDismiss');
      const button = await vi.waitFor(() => {
        const buttons = Array.from(
          confirmation.querySelectorAll<HTMLButtonElement>('button.alert-button'),
        );
        return (
          buttons.find((candidate) => candidate.textContent?.trim() === text) ??
          expect.fail(`No ${text} button yet`)
        );
      });
      button.click();
      await dismissed;
    }

    return { favoritesStore, title, clearAllButton, pressClearAll, answer };
  }

  it('shows the title that names the dialog', async () => {
    const { title } = await setup();

    expect(title()).toBe('Favorites');
  });

  it('disables Clear all while there are no favorites', async () => {
    const { clearAllButton } = await setup();

    expect(clearAllButton().disabled).toBe(true);
  });

  it('enables Clear all once there are favorites', async () => {
    const { clearAllButton } = await setup({ favoriteStationIds: [7] });

    expect(clearAllButton().disabled).toBe(false);
  });

  it('removes every favorite once the user confirms', async () => {
    const { favoritesStore, pressClearAll, answer } = await setup({ favoriteStationIds: [7, 9] });

    await pressClearAll();
    await answer('Remove all');

    expect(favoritesStore.count()).toBe(0);
  });

  it('keeps the favorites when the user cancels', async () => {
    const { favoritesStore, pressClearAll, answer } = await setup({ favoriteStationIds: [7] });

    await pressClearAll();
    await answer('Cancel');

    expect(favoritesStore.stationIds()).toEqual([7]);
  });
});

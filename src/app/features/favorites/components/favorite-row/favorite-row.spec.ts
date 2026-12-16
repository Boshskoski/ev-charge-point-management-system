import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { ariaOf } from '@shared/testing/ionic.fixtures';
import { FavoriteRow } from './favorite-row';

describe('FavoriteRow', () => {
  async function setup({ clickable = true, connector = false } = {}) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const fixture = TestBed.createComponent(FavoriteRow);
    fixture.componentRef.setInput('title', 'Oslo City');
    fixture.componentRef.setInput('clickable', clickable);
    fixture.componentRef.setInput('connector', connector);

    const selected = vi.fn();
    const removed = vi.fn();
    fixture.componentInstance.selected.subscribe(selected);
    fixture.componentInstance.removed.subscribe(removed);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const row = () => element.querySelector<HTMLIonItemElement>('ion-item')!;
    const title = () => row().querySelector('.favorite-row__title')?.textContent;
    const heart = () => row().querySelector<HTMLIonButtonElement>('ion-button')!;
    const connectorIcon = () => row().querySelector('ion-icon[slot="start"]');

    return { row, title, heart, connectorIcon, selected, removed };
  }

  it('shows the station name', async () => {
    const { title } = await setup();

    expect(title()).toBe('Oslo City');
  });

  it('selects the station when the row is clicked', async () => {
    const { row, selected } = await setup();

    row().click();

    expect(selected).toHaveBeenCalledOnce();
  });

  it('removes the favorite with the heart, without selecting the row', async () => {
    const { heart, selected, removed } = await setup();

    heart().click();

    expect(removed).toHaveBeenCalledOnce();
    expect(selected).not.toHaveBeenCalled();
  });

  it('names the heart after the station for screen readers', async () => {
    const { heart } = await setup();

    expect(ariaOf(heart(), 'aria-label')).toBe('Remove Oslo City from favorites');
  });

  it('is a button while its station is in the list', async () => {
    const { row } = await setup();

    expect(row().button).toBe(true);
    expect(row().classList).not.toContain('favorite-row--missing');
  });

  it('is not a button when its station is no longer in the list', async () => {
    const { row } = await setup({ clickable: false });

    expect(row().button).toBe(false);
    expect(row().classList).toContain('favorite-row--missing');
  });

  it('is indented with a connector icon when it shows a connector', async () => {
    const { row, connectorIcon } = await setup({ connector: true });

    expect(row().classList).toContain('favorite-row--connector');
    expect(connectorIcon()).not.toBeNull();
  });

  it('shows no connector icon for a station', async () => {
    const { connectorIcon } = await setup();

    expect(connectorIcon()).toBeNull();
  });
});

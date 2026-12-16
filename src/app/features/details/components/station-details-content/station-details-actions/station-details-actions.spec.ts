import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { ariaOf } from '@shared/testing/ionic.fixtures';
import { StationDetailsActions } from './station-details-actions';

describe('StationDetailsActions', () => {
  async function setup({ favorite = false } = {}) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const fixture = TestBed.createComponent(StationDetailsActions);
    fixture.componentRef.setInput('favorite', favorite);

    const favoriteToggled = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.favoriteToggled.subscribe(favoriteToggled);
    fixture.componentInstance.closed.subscribe(closed);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const heart = () => element.querySelector<HTMLIonButtonElement>('.panel-favorite')!;
    const closeButton = () => element.querySelector<HTMLIonButtonElement>('.panel-close')!;

    return { heart, closeButton, favoriteToggled, closed };
  }

  it('shows a pressed heart for a favorite station', async () => {
    const { heart } = await setup({ favorite: true });

    expect(ariaOf(heart(), 'aria-pressed')).toBe('true');
    expect(ariaOf(heart(), 'aria-label')).toBe('Remove station from favorites');
  });

  it('shows a heart that is not pressed for any other station', async () => {
    const { heart } = await setup({ favorite: false });

    expect(ariaOf(heart(), 'aria-pressed')).toBe('false');
    expect(ariaOf(heart(), 'aria-label')).toBe('Add station to favorites');
  });

  it('makes the heart of a favorite bigger', async () => {
    const { heart } = await setup({ favorite: true });

    expect(heart().classList).toContain('panel-favorite--active');
  });

  it('asks to toggle the favorite when the heart is pressed', async () => {
    const { heart, favoriteToggled } = await setup();

    heart().click();

    expect(favoriteToggled).toHaveBeenCalledOnce();
  });

  it('asks to close the details when the close button is pressed', async () => {
    const { closeButton, closed } = await setup();

    closeButton().click();

    expect(closed).toHaveBeenCalledOnce();
  });
});

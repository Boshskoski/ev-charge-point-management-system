import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { StationDetailsNotice } from './station-details-notice';

describe('StationDetailsNotice', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const fixture = TestBed.createComponent(StationDetailsNotice);
    const retry = vi.fn();
    fixture.componentInstance.retry.subscribe(retry);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const alert = () => element.querySelector('[role="alert"]')?.textContent;
    const pressRetry = () => element.querySelector<HTMLIonButtonElement>('ion-button')!.click();

    return { alert, pressRetry, retry };
  }

  it('tells the user, as an alert, that the details could not be loaded', async () => {
    const { alert } = await setup();

    expect(alert()).toContain('Could not load the full details.');
  });

  it('asks to load the details again when Retry is pressed', async () => {
    const { pressRetry, retry } = await setup();

    pressRetry();

    expect(retry).toHaveBeenCalledOnce();
  });
});

import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { stationDetails } from '@features/details/testing/station-details.fixtures';
import { StationDetailsSupport } from './station-details-support';

describe('StationDetailsSupport', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const details = stationDetails();
    const fixture = TestBed.createComponent(StationDetailsSupport);
    fixture.componentRef.setInput('support', details.support);
    fixture.componentRef.setInput('ownerName', details.ownedByCompanyName);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const text = () => element.textContent;
    const links = () =>
      Array.from(
        element.querySelectorAll<HTMLIonButtonElement>('.support-links ion-button'),
        (button) => button.href,
      );

    return { text, links };
  }

  it('shows who owns the station', async () => {
    const { text } = await setup();

    expect(text()).toContain('Owned by Example Charging AS');
  });

  it('links to the phone, the email, the website and the customer service', async () => {
    const { links } = await setup();

    expect(links()).toEqual([
      'tel:+4700000000',
      'mailto:support@example.com',
      'https://example.com',
      'https://support.example.com',
    ]);
  });
});

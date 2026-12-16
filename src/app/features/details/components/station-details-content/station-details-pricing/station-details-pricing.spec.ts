import { TestBed } from '@angular/core/testing';
import { stationDetails } from '@features/details/testing/station-details.fixtures';
import { StationDetailsPricing } from './station-details-pricing';

describe('StationDetailsPricing', () => {
  async function setup() {
    const fixture = TestBed.createComponent(StationDetailsPricing);
    fixture.componentRef.setInput('pricing', stationDetails().pricing);
    await fixture.whenStable();

    const text = () => (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ');

    return { text };
  }

  it('shows the price per kWh', async () => {
    const { text } = await setup();

    expect(text()).toContain('NOK0.50 per kWh');
  });

  it('shows the startup fee and the VAT', async () => {
    const { text } = await setup();

    expect(text()).toContain('Startup fee NOK0.50 · VAT 25%');
  });
});

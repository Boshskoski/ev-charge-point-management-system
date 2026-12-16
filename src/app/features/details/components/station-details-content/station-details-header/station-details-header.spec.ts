import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { StationDto } from '@core/models/dto/station/station.dto';
import { station } from '@core/testing/station.fixtures';
import { DetailsOrigin } from '@features/details/models/ui/details-origin.ui';
import { StationDetailsHeader } from './station-details-header';

describe('StationDetailsHeader', () => {
  async function setup(overrides: Partial<StationDto> = {}, origin?: DetailsOrigin) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const fixture = TestBed.createComponent(StationDetailsHeader);
    fixture.componentRef.setInput('station', station(overrides));
    fixture.componentRef.setInput('origin', origin);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const name = () => element.querySelector('h2')?.textContent;
    const text = () => element.textContent?.replace(/\s+/g, ' ');
    const logo = () => element.querySelector('img');
    const address = () => element.querySelector<HTMLAnchorElement>('.panel-address')!;
    const distance = () => element.querySelector('.panel-distance')?.textContent?.trim();
    const chips = () =>
      Array.from(element.querySelectorAll('ion-chip'), (chip) => chip.textContent?.trim());

    return { name, text, logo, address, distance, chips };
  }

  it('shows the name and the operator of the station', async () => {
    const { name, text } = await setup();

    expect(name()).toBe('Ullernbyggene');
    expect(text()).toContain('Example Charging');
  });

  it('shows the full address', async () => {
    const { address } = await setup();

    expect(address().textContent).toContain('Silurveien 42, 0380 Oslo, Norway');
  });

  it('shows the operator logo', async () => {
    const { logo } = await setup();

    expect(logo()?.getAttribute('alt')).toBe('Example Charging logo');
  });

  it('shows no logo when the operator has none', async () => {
    const { logo } = await setup({ operatorLogoUrl: '' });

    expect(logo()).toBeNull();
  });

  it('opens Google Maps directions to the station coordinates in a new tab from the address', async () => {
    const { address } = await setup({ latitude: 59.933706, longitude: 10.657575 });

    const url = new URL(address().href);

    expect(address().target).toBe('_blank');
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/');
    expect(url.searchParams.get('destination')).toBe('59.933706,10.657575');
  });

  it('names the address link as directions for screen readers', async () => {
    const { address } = await setup();

    expect(address().getAttribute('aria-label')).toBe(
      'Directions to Silurveien 42, 0380 Oslo, Norway',
    );
  });

  it('shows no distance while the user position is unknown', async () => {
    const { distance } = await setup();

    expect(distance()).toBeUndefined();
  });

  it('shows how far away the station is once the user position is known', async () => {
    const { distance } = await setup({}, { latitude: 59.9139, longitude: 10.7522 });

    expect(distance()).toBe('5.7 km away');
  });

  it('shows Open for an open station', async () => {
    const { chips } = await setup({ isOpen: true });

    expect(chips()[0]).toBe('Open');
  });

  it('shows Closed for a closed station', async () => {
    const { chips } = await setup({ isOpen: false });

    expect(chips()[0]).toBe('Closed');
  });
});

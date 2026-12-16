import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { ChargePoint } from '@features/details/models/ui/charge-point.ui';
import { stationDetails } from '@features/details/testing/station-details.fixtures';
import { ariaOf } from '@shared/testing/ionic.fixtures';
import { StationDetailsChargePoints } from './station-details-charge-points';

describe('StationDetailsChargePoints', () => {
  const [zaptec, aura] = stationDetails().chargingPoints;

  async function setup({
    chargePoints = [zaptec, aura],
    favoriteIds = new Set<number>(),
    showConnectorTypes = true,
  } = {}) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const fixture = TestBed.createComponent(StationDetailsChargePoints);
    fixture.componentRef.setInput('chargePoints', chargePoints as readonly ChargePoint[]);
    fixture.componentRef.setInput('favoriteIds', favoriteIds);
    fixture.componentRef.setInput('showConnectorTypes', showConnectorTypes);

    const favoriteToggled = vi.fn();
    fixture.componentInstance.favoriteToggled.subscribe(favoriteToggled);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const text = () => element.textContent?.replace(/\s+/g, ' ');
    const rows = () => element.querySelectorAll('.charge-point');
    const meta = () =>
      element.querySelector('.charge-point__meta')?.textContent?.replace(/\s+/g, ' ').trim();
    const flags = () => element.querySelector('.charge-point__flags')?.textContent;
    const hearts = () =>
      Array.from(element.querySelectorAll<HTMLIonButtonElement>('.charge-point__favorite'));
    const pressedHearts = () => hearts().map((heart) => ariaOf(heart, 'aria-pressed'));

    return { text, rows, meta, flags, hearts, pressedHearts, favoriteToggled };
  }

  it('counts the charge points in the heading', async () => {
    const { text } = await setup();

    expect(text()).toContain('Charge points (2)');
  });

  it('shows every charge point with its name and status', async () => {
    const { text } = await setup();

    expect(text()).toContain('Zaptec Go');
    expect(text()).toContain('Preparing');
    expect(text()).toContain('Aura 1');
  });

  it('shows the connector type, power, voltage and charger code of a charge point', async () => {
    const { meta } = await setup();

    expect(meta()).toBe('Type - 2 · 22.2 kW · 400 V · V10D');
  });

  it('leaves out the connector type when the station has only one type', async () => {
    const { meta } = await setup({ showConnectorTypes: false });

    expect(meta()).toBe('22.2 kW · 400 V · V10D');
  });

  it('says so when the station has no charge points', async () => {
    const { text, rows } = await setup({ chargePoints: [] });

    expect(text()).toContain('Charge points (0)');
    expect(text()).toContain('No charge points are reported for this station.');
    expect(rows()).toHaveLength(0);
  });

  it('flags a charge point that is closed', async () => {
    const { flags } = await setup({
      chargePoints: [{ ...zaptec, isOpen: false }],
    });

    expect(flags()).toContain('Closed');
  });

  it('shows no flags for a charge point that is open', async () => {
    const { flags } = await setup({ chargePoints: [zaptec] });

    expect(flags()).toBeUndefined();
  });

  it('presses the heart of every favorite charge point', async () => {
    const { pressedHearts } = await setup({ favoriteIds: new Set([zaptec.chargePointId]) });

    expect(pressedHearts()).toEqual(['true', 'false']);
  });

  it('asks to toggle the favorite of the charge point whose heart was pressed', async () => {
    const { hearts, favoriteToggled } = await setup();

    hearts()[1].click();

    expect(favoriteToggled).toHaveBeenCalledExactlyOnceWith(aura);
  });
});

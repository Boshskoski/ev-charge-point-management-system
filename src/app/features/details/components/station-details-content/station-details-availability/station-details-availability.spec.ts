import { TestBed } from '@angular/core/testing';
import { station } from '@core/testing/station.fixtures';
import { StationDetailsAvailability } from './station-details-availability';

describe('StationDetailsAvailability', () => {
  async function setup() {
    const fixture = TestBed.createComponent(StationDetailsAvailability);
    fixture.componentRef.setInput(
      'station',
      station({
        availableBoxes: 29,
        occupiedBoxes: 3,
        offlineBoxes: 0,
        totalBoxes: 32,
        kWhMin: 22.2,
        kWhMax: 22.2,
      }),
    );
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const counters = () =>
      Array.from(element.querySelectorAll('.counter'), (counter) => ({
        label: counter.querySelector('dt')?.textContent,
        value: counter.querySelector('dd')?.textContent,
      }));
    const connector = () => element.querySelector('.connectors li')?.textContent;
    const power = () => element.querySelector('.connectors .power')?.textContent;

    return { counters, connector, power };
  }

  it('shows how many chargers are available, occupied, offline and in total', async () => {
    const { counters } = await setup();

    expect(counters()).toEqual([
      { label: 'Available', value: '29' },
      { label: 'Occupied', value: '3' },
      { label: 'Offline', value: '0' },
      { label: 'Total', value: '32' },
    ]);
  });

  it('lists every connector with how many of it are available', async () => {
    const { connector } = await setup();

    expect(connector()).toContain('Type - 2');
    expect(connector()).toContain('29 / 32 available');
  });

  it('shows the charging power under the connectors', async () => {
    const { power } = await setup();

    expect(power()).toContain('Charging power');
    expect(power()).toContain('22.2 kW');
  });
});

import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { Station } from '@core/models/ui/station/station.ui';
import { station } from '@core/testing/station.fixtures';
import { StationDetailsStore } from '@features/details/store/station-details.store';
import { stationDetails } from '@features/details/testing/station-details.fixtures';
import { StationDetailsDesktop } from './station-details-desktop';

describe('StationDetailsDesktop', () => {
  const ullern = station({ id: 1, name: 'Ullern' });
  const majorstua = station({ id: 2, name: 'Majorstua' });
  const details = stationDetails();

  async function setup() {
    const detailsStore = { reload: vi.fn(), clearSelection: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({}),
        { provide: StationDetailsStore, useValue: detailsStore },
      ],
    });
    const fixture = TestBed.createComponent(StationDetailsDesktop);

    const stationFavoriteToggled = vi.fn();
    const chargePointFavoriteToggled = vi.fn();
    fixture.componentInstance.stationFavoriteToggled.subscribe(stationFavoriteToggled);
    fixture.componentInstance.chargePointFavoriteToggled.subscribe(chargePointFavoriteToggled);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const panel = () => element.querySelector<HTMLElement>('aside');
    const click = (selector: string) => element.querySelector<HTMLElement>(selector)!.click();

    async function show(shown: Station, status: 'resolved' | 'error' = 'resolved'): Promise<void> {
      fixture.componentRef.setInput('view', {
        station: shown,
        details: status === 'resolved' ? { ...details } : undefined,
        status,
      });
      await fixture.whenStable();
    }

    function scrollDown(): void {
      panel()!.style.maxHeight = '100px';
      panel()!.scrollTop = 100;
    }

    return {
      element,
      panel,
      click,
      show,
      scrollDown,
      detailsStore,
      stationFavoriteToggled,
      chargePointFavoriteToggled,
    };
  }

  it('takes its width and margin from the shared details layout', async () => {
    const { element } = await setup();

    expect(element.style.getPropertyValue('--side-panel-width')).toBe('400px');
    expect(element.style.getPropertyValue('--side-panel-margin')).toBe('16px');
  });

  it('shows no panel while there is no station to show', async () => {
    const { panel } = await setup();

    expect(panel()).toBeNull();
  });

  it('shows the station and its details in a labelled side panel', async () => {
    const { panel, show } = await setup();

    await show(ullern);

    expect(panel()?.getAttribute('aria-label')).toBe('Station details');
    expect(panel()?.textContent).toContain('Ullern');
    expect(panel()?.textContent).toContain('Charge points (2)');
  });

  it('clears the selection when the close button is pressed', async () => {
    const { show, click, detailsStore } = await setup();
    await show(ullern);

    click('.panel-close');

    expect(detailsStore.clearSelection).toHaveBeenCalledOnce();
  });

  it('loads the details again when Retry is pressed in the error notice', async () => {
    const { show, click, detailsStore } = await setup();
    await show(ullern, 'error');

    click('.notice ion-button');

    expect(detailsStore.reload).toHaveBeenCalledOnce();
  });

  it('passes on the favorite toggles of the station and its charge points', async () => {
    const { show, click, stationFavoriteToggled, chargePointFavoriteToggled } = await setup();
    await show(ullern);

    click('.panel-favorite');
    click('.charge-point__favorite');

    expect(stationFavoriteToggled).toHaveBeenCalledExactlyOnceWith(ullern.chargingStationId);
    expect(chargePointFavoriteToggled).toHaveBeenCalledOnce();
  });

  it('scrolls back to the top when another station is shown', async () => {
    const { panel, show, scrollDown } = await setup();
    await show(ullern);
    scrollDown();

    await show(majorstua);

    expect(panel()?.scrollTop).toBe(0);
  });

  it('keeps the scroll position when the same station gets fresh details', async () => {
    const { panel, show, scrollDown } = await setup();
    await show(ullern);
    scrollDown();

    await show(ullern);

    expect(panel()?.scrollTop).toBe(100);
  });
});

import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { Station } from '@core/models/ui/station/station.ui';
import { station } from '@core/testing/station.fixtures';
import { StationDetailsStore } from '@features/details/store/station-details.store';
import { stationDetails } from '@features/details/testing/station-details.fixtures';
import { nextEvent } from '@shared/testing/ionic.fixtures';
import { StationDetailsMobile } from './station-details-mobile';

describe('StationDetailsMobile', () => {
  const ullern = station({ id: 1, name: 'Ullern' });
  const majorstua = station({ id: 2, name: 'Majorstua' });
  const details = stationDetails();

  async function setup() {
    const detailsStore = { reload: vi.fn(), clearSelection: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ animated: false }),
        { provide: StationDetailsStore, useValue: detailsStore },
      ],
    });
    const fixture = TestBed.createComponent(StationDetailsMobile);

    const stationFavoriteToggled = vi.fn();
    const chargePointFavoriteToggled = vi.fn();
    fixture.componentInstance.stationFavoriteToggled.subscribe(stationFavoriteToggled);
    fixture.componentInstance.chargePointFavoriteToggled.subscribe(chargePointFavoriteToggled);
    await fixture.whenStable();

    const sheet = (fixture.nativeElement as HTMLElement).querySelector('ion-modal')!;
    onTestFinished(() => sheet.remove());

    const text = () => sheet.querySelector('app-station-details-content')?.textContent;
    const click = (selector: string) => sheet.querySelector<HTMLElement>(selector)!.click();
    const content = () => sheet.querySelector('ion-content')!;

    function show(shown: Station, status: 'resolved' | 'error' = 'resolved'): Promise<void> {
      fixture.componentRef.setInput('view', {
        station: shown,
        details: status === 'resolved' ? { ...details } : undefined,
        status,
      });
      return fixture.whenStable();
    }

    async function open(shown: Station, status: 'resolved' | 'error' = 'resolved'): Promise<void> {
      const presented = nextEvent(sheet, 'didPresent');
      await show(shown, status);
      await presented;
    }

    return {
      sheet,
      text,
      click,
      content,
      show,
      open,
      detailsStore,
      stationFavoriteToggled,
      chargePointFavoriteToggled,
    };
  }

  it('stays closed while there is no station to show', async () => {
    const { sheet, text } = await setup();

    expect(sheet.isOpen).toBe(false);
    expect(text()).toBeUndefined();
  });

  it('opens as a sheet that covers only part of the map', async () => {
    const { sheet, open } = await setup();

    await open(ullern);

    expect(sheet.isOpen).toBe(true);
    expect(sheet.breakpoints).toEqual([0, 0.4, 0.7, 1]);
    expect(sheet.initialBreakpoint).toBe(0.4);
  });

  it('keeps the map usable behind the sheet until it is pulled up', async () => {
    const { sheet, open } = await setup();

    await open(ullern);

    expect(sheet.backdropBreakpoint).toBe(0.7);
  });

  it('shows the station with its details', async () => {
    const { text, open } = await setup();

    await open(ullern);

    expect(text()).toContain('Ullern');
    expect(text()).toContain('Charge points (2)');
  });

  it('shows the station with a notice when its details cannot be loaded', async () => {
    const { text, open } = await setup();

    await open(majorstua, 'error');

    expect(text()).toContain('Majorstua');
    expect(text()).toContain('Could not load the full details.');
  });

  it('loads the details again when Retry is pressed', async () => {
    const { click, open, detailsStore } = await setup();
    await open(majorstua, 'error');

    click('.notice ion-button');

    expect(detailsStore.reload).toHaveBeenCalledOnce();
  });

  it('clears the selection when the sheet is swiped away', async () => {
    const { sheet, open, detailsStore } = await setup();
    await open(ullern);

    await sheet.dismiss();

    expect(detailsStore.clearSelection).toHaveBeenCalledOnce();
  });

  it('closes the sheet, and clears the selection, with the close button', async () => {
    const { sheet, click, open, detailsStore } = await setup();
    await open(ullern);
    const dismissed = nextEvent(sheet, 'didDismiss');

    click('.panel-close');
    await dismissed;

    expect(detailsStore.clearSelection).toHaveBeenCalledOnce();
  });

  it('passes on the favorite toggles of the station and its charge points', async () => {
    const { click, open, stationFavoriteToggled, chargePointFavoriteToggled } = await setup();
    await open(ullern);

    click('.panel-favorite');
    click('.charge-point__favorite');

    expect(stationFavoriteToggled).toHaveBeenCalledExactlyOnceWith(ullern.chargingStationId);
    expect(chargePointFavoriteToggled).toHaveBeenCalledOnce();
  });

  it('scrolls back to the top when another station is shown', async () => {
    const { content, show, open } = await setup();
    await open(ullern);
    const scrollToTop = vi.spyOn(content(), 'scrollToTop').mockResolvedValue();

    await show(majorstua);

    expect(scrollToTop).toHaveBeenCalledOnce();
  });

  it('keeps the scroll position when the same station gets fresh details', async () => {
    const { content, show, open } = await setup();
    await open(ullern);
    const scrollToTop = vi.spyOn(content(), 'scrollToTop').mockResolvedValue();

    await show(ullern);

    expect(scrollToTop).not.toHaveBeenCalled();
  });
});

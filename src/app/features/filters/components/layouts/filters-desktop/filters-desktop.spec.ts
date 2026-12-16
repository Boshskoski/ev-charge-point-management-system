import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { of } from 'rxjs';
import { StationMapper } from '@core/services/station.mapper';
import { StationsApiService } from '@core/services/stations-api.service';
import { FILTERS_TRIGGER_ID } from '@features/filters/constants/filters-trigger-id.const';
import { filterStationDtos } from '@features/filters/testing/filters.fixtures';
import { nextEvent } from '@shared/testing/ionic.fixtures';
import { FiltersDesktop } from './filters-desktop';

describe('FiltersDesktop', () => {
  const threeStations = new StationMapper().stationsDtoToUi(filterStationDtos());

  async function setup({ matchCount = 3 } = {}) {
    onTestFinished(() => localStorage.removeItem('stations.filters.v1'));
    const filtersButton = Object.assign(document.createElement('button'), {
      id: FILTERS_TRIGGER_ID,
    });
    document.body.append(filtersButton);
    onTestFinished(() => filtersButton.remove());

    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ animated: false }),
        { provide: StationsApiService, useValue: { getStations: () => of(threeStations) } },
      ],
    });
    const fixture = TestBed.createComponent(FiltersDesktop);
    fixture.componentRef.setInput('matchCount', matchCount);
    await fixture.whenStable();

    const popover = (fixture.nativeElement as HTMLElement).querySelector('ion-popover')!;
    onTestFinished(() => popover.remove());
    const presented = nextEvent(popover, 'didPresent');
    fixture.componentRef.setInput('open', true);
    await presented;

    const isOpen = () => fixture.componentInstance.open();
    const matchText = () =>
      popover.querySelector('.filters-count')?.textContent?.replace(/\s+/g, ' ').trim();
    const filterGroups = () => popover.querySelectorAll('app-filters-content ion-list');
    const pointerEventsOf = (element: Element | null | undefined) =>
      element && getComputedStyle(element).pointerEvents;

    async function closeBy(action: () => unknown): Promise<void> {
      const dismissed = nextEvent(popover, 'didDismiss');
      await action();
      await dismissed;
      await fixture.whenStable();
    }

    return { popover, isOpen, matchText, filterGroups, pointerEventsOf, closeBy };
  }

  it('opens under the filters button', async () => {
    const { popover } = await setup();

    expect(popover.trigger).toBe(FILTERS_TRIGGER_ID);
    expect(popover.side).toBe('bottom');
    expect(popover.alignment).toBe('end');
  });

  it('shows the filter groups', async () => {
    const { filterGroups } = await setup();

    expect(filterGroups()).toHaveLength(3);
  });

  it('keeps the map visible and usable while it is open', async () => {
    const { popover, pointerEventsOf } = await setup();

    expect(popover.showBackdrop).toBe(false);
    expect(popover.focusTrap).toBe(false);
    expect(pointerEventsOf(popover)).toBe('none');
    expect(pointerEventsOf(popover.shadowRoot?.querySelector('[part~="backdrop"]'))).toBe('none');
    expect(pointerEventsOf(popover.shadowRoot?.querySelector('[part~="content"]'))).toBe('auto');
  });

  it.each([
    [3, '3 of 3 stations shown'],
    [1, '1 of 3 stations shown'],
    [0, 'No stations match'],
  ])('tells how many stations the filters leave on the map: %i', async (matchCount, text) => {
    const { matchText } = await setup({ matchCount });

    expect(matchText()).toBe(text);
  });

  it('closes with its close button', async () => {
    const { popover, isOpen, closeBy } = await setup();

    await closeBy(() => popover.querySelector<HTMLElement>('.filters-close')!.click());

    expect(isOpen()).toBe(false);
  });

  it('closes when the window is resized', async () => {
    const { isOpen, closeBy } = await setup();

    await closeBy(() => window.dispatchEvent(new Event('resize')));

    expect(isOpen()).toBe(false);
  });

  it('reports that it is closed when Ionic dismisses it', async () => {
    const { popover, isOpen, closeBy } = await setup();

    await closeBy(() => popover.dismiss());

    expect(isOpen()).toBe(false);
  });
});

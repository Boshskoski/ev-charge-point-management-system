import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { of } from 'rxjs';
import { StationMapper } from '@core/services/station.mapper';
import { StationsApiService } from '@core/services/stations-api.service';
import { filterStationDtos } from '@features/filters/testing/filters.fixtures';
import { nextEvent } from '@shared/testing/ionic.fixtures';
import { FiltersMobile } from './filters-mobile';

describe('FiltersMobile', () => {
  const threeStations = new StationMapper().stationsDtoToUi(filterStationDtos());

  async function setup({ matchCount = 3 } = {}) {
    onTestFinished(() => localStorage.removeItem('stations.filters.v1'));
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ animated: false }),
        { provide: StationsApiService, useValue: { getStations: () => of(threeStations) } },
      ],
    });
    const fixture = TestBed.createComponent(FiltersMobile);
    fixture.componentRef.setInput('matchCount', matchCount);
    await fixture.whenStable();

    const sheet = (fixture.nativeElement as HTMLElement).querySelector('ion-modal')!;
    onTestFinished(() => sheet.remove());
    const presented = nextEvent(sheet, 'didPresent');
    fixture.componentRef.setInput('open', true);
    await presented;

    const isOpen = () => fixture.componentInstance.open();
    const showButton = () => sheet.querySelector<HTMLIonButtonElement>('.filters-show')!;
    const filterGroups = () =>
      sheet.querySelectorAll('.auto-height-sheet__body app-filters-content ion-list');

    async function closeBy(action: () => unknown): Promise<void> {
      const dismissed = nextEvent(sheet, 'didDismiss');
      await action();
      await dismissed;
      await fixture.whenStable();
    }

    return { sheet, isOpen, showButton, filterGroups, closeBy };
  }

  it('opens as a sheet that is as tall as its content', async () => {
    const { sheet } = await setup();

    expect(sheet.breakpoints).toEqual([0, 1]);
    expect(sheet.initialBreakpoint).toBe(1);
  });

  it('shows the filter groups in a scrollable body', async () => {
    const { filterGroups } = await setup();

    expect(filterGroups()).toHaveLength(3);
  });

  it.each([
    [3, 'Show 3 stations'],
    [1, 'Show 1 station'],
    [0, 'No matching stations'],
  ])('tells on its button how many stations match: %i', async (matchCount, text) => {
    const { showButton } = await setup({ matchCount });

    expect(showButton().textContent?.replace(/\s+/g, ' ').trim()).toBe(text);
  });

  it('closes with the Show button', async () => {
    const { isOpen, showButton, closeBy } = await setup();

    await closeBy(() => showButton().click());

    expect(isOpen()).toBe(false);
  });

  it('reports that it is closed when the sheet is swiped away', async () => {
    const { sheet, isOpen, closeBy } = await setup();

    await closeBy(() => sheet.dismiss());

    expect(isOpen()).toBe(false);
  });
});

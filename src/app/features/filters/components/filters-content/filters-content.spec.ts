import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { of } from 'rxjs';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { StationDto } from '@core/models/dto/station/station.dto';
import { StationMapper } from '@core/services/station.mapper';
import { StationsApiService } from '@core/services/stations-api.service';
import { EMPTY_STATION_FILTERS } from '@features/filters/constants/empty-station-filters.const';
import { AvailabilityFilter } from '@features/filters/enums/availability-filter.enum';
import { FiltersStore } from '@features/filters/store/filters.store';
import { filterStationDtos, toggleCheckbox } from '@features/filters/testing/filters.fixtures';
import { FiltersContent } from './filters-content';

describe('FiltersContent', () => {
  async function setup(loadedStations: readonly StationDto[] = filterStationDtos()) {
    onTestFinished(() => localStorage.removeItem('stations.filters.v1'));
    const stations = new StationMapper().stationsDtoToUi(loadedStations);
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({}),
        { provide: StationsApiService, useValue: { getStations: () => of(stations) } },
      ],
    });
    const filtersStore = TestBed.inject(FiltersStore);
    const fixture = TestBed.createComponent(FiltersContent);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const groups = () =>
      Array.from(element.querySelectorAll('ion-list-header'), (header) =>
        header.textContent?.trim(),
      );
    const options = () =>
      Array.from(element.querySelectorAll('ion-checkbox'), (checkbox) =>
        checkbox.textContent?.trim(),
      );
    const checkedOptions = () =>
      Array.from(element.querySelectorAll('ion-checkbox'))
        .filter((checkbox) => checkbox.checked)
        .map((checkbox) => checkbox.textContent?.trim());

    async function check(label: string, checked = true): Promise<void> {
      toggleCheckbox(element, label, checked);
      await fixture.whenStable();
    }

    return { fixture, filtersStore, groups, options, checkedOptions, check };
  }

  it('shows the availability, opening and connector type groups', async () => {
    const { groups } = await setup();

    expect(groups()).toEqual(['Availability', 'Opening', 'Connector type']);
  });

  it('offers the connector types of the loaded stations', async () => {
    const { options } = await setup();

    expect(options()).toEqual([
      'Has free chargers',
      'No free chargers',
      'Open',
      'Closed',
      'Type - 2',
      'CCS2',
    ]);
  });

  it('hides the connector type group while no stations are loaded', async () => {
    const { groups } = await setup([]);

    expect(groups()).toEqual(['Availability', 'Opening']);
  });

  it('checks the options of the current filters', async () => {
    const { fixture, filtersStore, checkedOptions } = await setup();

    filtersStore.setFilters({ ...EMPTY_STATION_FILTERS, connectorTypes: [CPConnectorTypeID.CCS2] });
    await fixture.whenStable();

    expect(checkedOptions()).toEqual(['CCS2']);
  });

  it('applies an option to the filters as soon as it is checked', async () => {
    const { filtersStore, check } = await setup();

    await check('No free chargers');

    expect(filtersStore.filters().availability).toEqual([AvailabilityFilter.Unavailable]);
  });

  it('keeps the other groups when one group changes', async () => {
    const { filtersStore, check } = await setup();
    await check('CCS2');

    await check('No free chargers');
    await check('No free chargers', false);

    expect(filtersStore.filters()).toEqual({
      ...EMPTY_STATION_FILTERS,
      connectorTypes: [CPConnectorTypeID.CCS2],
    });
  });
});

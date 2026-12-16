import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { CPConnectorTypeID } from '@core/enums/station/cp-connector-type-id.enum';
import { FiltersStore } from '@features/filters/store/filters.store';
import { FiltersHeader } from './filters-header';

describe('FiltersHeader', () => {
  async function setup({ connectorTypes = [] as CPConnectorTypeID[] } = {}) {
    onTestFinished(() => localStorage.removeItem('stations.filters.v1'));
    TestBed.configureTestingModule({ providers: [provideIonicAngular({ animated: false })] });
    const filtersStore = TestBed.inject(FiltersStore);
    filtersStore.setFilter('connectorTypes', connectorTypes);
    const fixture = TestBed.createComponent(FiltersHeader);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const title = () => element.querySelector('#filters-title')?.textContent?.trim();
    const clearAllButton = () => element.querySelector<HTMLIonButtonElement>('.filters-clear')!;

    return { filtersStore, title, clearAllButton };
  }

  it('shows the title that names the dialog', async () => {
    const { title } = await setup();

    expect(title()).toBe('Filters');
  });

  it('disables Clear all while no filter is selected', async () => {
    const { clearAllButton } = await setup();

    expect(clearAllButton().disabled).toBe(true);
  });

  it('enables Clear all once a filter is selected', async () => {
    const { clearAllButton } = await setup({ connectorTypes: [CPConnectorTypeID.Type2] });

    expect(clearAllButton().disabled).toBe(false);
  });

  it('clears every filter with Clear all', async () => {
    const { filtersStore, clearAllButton } = await setup({
      connectorTypes: [CPConnectorTypeID.Type2],
    });

    clearAllButton().click();

    expect(filtersStore.activeFilterCount()).toBe(0);
  });
});

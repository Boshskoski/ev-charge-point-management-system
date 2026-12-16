import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { OPENING_FILTER_OPTIONS } from '@features/filters/constants/station-filter-options.const';
import { OpeningFilter } from '@features/filters/enums/opening-filter.enum';
import { toggleCheckbox } from '@features/filters/testing/filters.fixtures';
import { FilterGroup } from './filter-group';

describe('FilterGroup', () => {
  async function setup(selected: OpeningFilter[]) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const fixture = TestBed.createComponent<FilterGroup<OpeningFilter>>(FilterGroup);
    fixture.componentRef.setInput('heading', 'Opening');
    fixture.componentRef.setInput('options', OPENING_FILTER_OPTIONS);
    fixture.componentRef.setInput('selected', selected);

    const selectedChange = vi.fn();
    fixture.componentInstance.selected.subscribe(selectedChange);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const list = () => element.querySelector('ion-list')!;
    const heading = () => list().querySelector('ion-list-header')?.textContent?.trim();
    const checkboxes = () => Array.from(element.querySelectorAll('ion-checkbox'));
    const labels = () => checkboxes().map((checkbox) => checkbox.textContent?.trim());
    const checked = () => checkboxes().map((checkbox) => checkbox.checked);
    const toggle = (label: string, value: boolean) => toggleCheckbox(element, label, value);

    return { list, heading, labels, checked, toggle, selectedChange };
  }

  it('shows the heading and names the list after it', async () => {
    const { list, heading } = await setup([]);

    expect(heading()).toBe('Opening');
    expect(list().getAttribute('aria-label')).toBe('Opening');
  });

  it('shows one checkbox per option', async () => {
    const { labels } = await setup([]);

    expect(labels()).toEqual(['Open', 'Closed']);
  });

  it('checks the selected options', async () => {
    const { checked } = await setup([OpeningFilter.Closed]);

    expect(checked()).toEqual([false, true]);
  });

  it('adds an option to the selection when it is checked', async () => {
    const { toggle, selectedChange } = await setup([OpeningFilter.Closed]);

    toggle('Open', true);

    expect(selectedChange).toHaveBeenCalledExactlyOnceWith([
      OpeningFilter.Closed,
      OpeningFilter.Open,
    ]);
  });

  it('removes an option from the selection when it is unchecked', async () => {
    const { toggle, selectedChange } = await setup([OpeningFilter.Closed]);

    toggle('Closed', false);

    expect(selectedChange).toHaveBeenCalledExactlyOnceWith([]);
  });
});

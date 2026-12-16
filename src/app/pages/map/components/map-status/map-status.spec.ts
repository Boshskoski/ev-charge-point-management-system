import { ResourceStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { MapStatus } from './map-status';

describe('MapStatus', () => {
  interface Options {
    stationCount?: number;
    matchCount?: number;
    detailsLoading?: boolean;
  }

  async function setup(
    stationsStatus: ResourceStatus,
    { stationCount = 0, matchCount = stationCount, detailsLoading = false }: Options = {},
  ) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const fixture = TestBed.createComponent(MapStatus);
    fixture.componentRef.setInput('stationsStatus', stationsStatus);
    fixture.componentRef.setInput('stationCount', stationCount);
    fixture.componentRef.setInput('matchCount', matchCount);
    fixture.componentRef.setInput('detailsLoading', detailsLoading);

    const retry = vi.fn();
    const clearFilters = vi.fn();
    fixture.componentInstance.retry.subscribe(retry);
    fixture.componentInstance.clearFilters.subscribe(clearFilters);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const text = () => element.textContent?.trim();
    const pressButton = () => element.querySelector<HTMLIonButtonElement>('ion-button')!.click();

    return { text, pressButton, retry, clearFilters };
  }

  it.each(['loading', 'reloading'] as const)(
    'says the stations are loading while the request is %s',
    async (status) => {
      const { text } = await setup(status);

      expect(text()).toBe('Loading stations…');
    },
  );

  it('shows an error when the stations cannot be loaded', async () => {
    const { text } = await setup('error');

    expect(text()).toContain('Could not load stations.');
  });

  it('loads the stations again when Retry is pressed', async () => {
    const { pressButton, retry } = await setup('error');

    pressButton();

    expect(retry).toHaveBeenCalledOnce();
  });

  it('says so when there are no stations at all', async () => {
    const { text } = await setup('resolved', { stationCount: 0 });

    expect(text()).toBe('No stations to show.');
  });

  it('says so when the filters hide every station', async () => {
    const { text } = await setup('resolved', { stationCount: 3, matchCount: 0 });

    expect(text()).toContain('No stations match the filters.');
  });

  it('clears the filters when Clear filters is pressed', async () => {
    const { pressButton, clearFilters } = await setup('resolved', {
      stationCount: 3,
      matchCount: 0,
    });

    pressButton();

    expect(clearFilters).toHaveBeenCalledOnce();
  });

  it('says the details are loading while a clicked station loads', async () => {
    const { text } = await setup('resolved', { stationCount: 3, detailsLoading: true });

    expect(text()).toBe('Loading station details…');
  });

  it('shows nothing once the stations are loaded and shown', async () => {
    const { text } = await setup('resolved', { stationCount: 3 });

    expect(text()).toBe('');
  });
});

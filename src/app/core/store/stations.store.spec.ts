import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { Station } from '@core/models/ui/station/station.ui';
import { StationMapper } from '@core/services/station.mapper';
import { StationsApiService } from '@core/services/stations-api.service';
import { stationDto } from '@core/testing/station.fixtures';
import { StationsStore } from './stations.store';

describe('StationsStore', () => {
  function setup(getStations: () => Observable<readonly Station[]>) {
    TestBed.configureTestingModule({
      providers: [{ provide: StationsApiService, useValue: { getStations } }],
    });
    const store = TestBed.inject(StationsStore);
    const responseArrives = () => TestBed.inject(ApplicationRef).whenStable();

    return { store, responseArrives };
  }

  function twoStations(): readonly Station[] {
    return new StationMapper().stationsDtoToUi([stationDto({ id: 1 }), stationDto({ id: 2 })]);
  }

  it('is loading, with no stations, while the request runs', () => {
    const { store } = setup(() => new Subject<readonly Station[]>());

    TestBed.tick();

    expect(store.status()).toBe('loading');
    expect(store.stations()).toEqual([]);
  });

  it('shows the stations once the API answers', async () => {
    const stations = twoStations();
    const { store, responseArrives } = setup(() => of(stations));

    await responseArrives();

    expect(store.status()).toBe('resolved');
    expect(store.stations()).toBe(stations);
  });

  it('shows an error, with no stations, when the request fails', async () => {
    const { store, responseArrives } = setup(() => throwError(() => new Error('boom')));

    await responseArrives();

    expect(store.status()).toBe('error');
    expect(store.stations()).toEqual([]);
  });

  it('loads the stations again on reload after an error', async () => {
    const stations = twoStations();
    const getStations = vi.fn<() => Observable<readonly Station[]>>();
    getStations
      .mockReturnValueOnce(throwError(() => new Error('boom')))
      .mockReturnValue(of(stations));
    const { store, responseArrives } = setup(getStations);
    await responseArrives();

    store.reload();
    await responseArrives();

    expect(store.status()).toBe('resolved');
    expect(store.stations()).toBe(stations);
  });

  it('finds a loaded station by id', async () => {
    const stations = twoStations();
    const { store, responseArrives } = setup(() => of(stations));

    await responseArrives();

    expect(store.findStation(2)).toBe(stations[1]);
  });

  it.each([
    ['an unknown id', 999],
    ['no id', undefined],
  ])('finds nothing for %s', async (_, id) => {
    const { store, responseArrives } = setup(() => of(twoStations()));

    await responseArrives();

    expect(store.findStation(id)).toBeUndefined();
  });

  it('finds nothing while the stations are loading', () => {
    const { store } = setup(() => new Subject<readonly Station[]>());

    TestBed.tick();

    expect(store.findStation(1)).toBeUndefined();
  });
});

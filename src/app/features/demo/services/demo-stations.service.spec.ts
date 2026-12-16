import { TestBed } from '@angular/core/testing';
import { StationDto } from '@core/models/dto/station/station.dto';
import { stationDto } from '@core/testing/station.fixtures';
import { DEMO_STATIONS_CONFIG } from '@features/demo/constants/demo-stations-config.const';
import { DemoStationsService } from './demo-stations.service';

describe('DemoStationsService', () => {
  const ullern = stationDto({ id: 7, name: 'Ullern' });
  const majorstua = stationDto({ id: 40, name: 'Majorstua' });
  const realStations = [ullern, majorstua];

  function setup() {
    const service = TestBed.inject(DemoStationsService);

    return { service };
  }

  function isNearItsCity(station: StationDto, index: number): boolean {
    const { cities, latitudeSpread, longitudeSpread } = DEMO_STATIONS_CONFIG;
    const city = cities[index % cities.length];
    return (
      Math.abs(station.latitude - city.latitude) <= latitudeSpread / 2 &&
      Math.abs(station.longitude - city.longitude) <= longitudeSpread / 2
    );
  }

  it('fills the list up to the requested count', () => {
    const { service } = setup();

    expect(service.generate(realStations, 6)).toHaveLength(6);
  });

  it('keeps the real stations first', () => {
    const { service } = setup();

    expect(service.generate(realStations, 6).slice(0, 2)).toEqual(realStations);
  });

  it('names the copies after the real stations, with a demo number', () => {
    const { service } = setup();

    const copies = service.generate(realStations, 6).slice(2);

    expect(copies.map((station) => station.name)).toEqual([
      'Ullern (demo 1)',
      'Majorstua (demo 2)',
      'Ullern (demo 3)',
      'Majorstua (demo 4)',
    ]);
  });

  it('numbers the copies after the highest real id', () => {
    const { service } = setup();

    const copies = service.generate(realStations, 4).slice(2);

    expect(copies.map((station) => station.id)).toEqual([41, 42]);
  });

  it('gives every station a unique id', () => {
    const { service } = setup();

    const ids = service.generate(realStations, 1000).map((station) => station.id);

    expect(new Set(ids).size).toBe(1000);
  });

  it('places every copy around one of the configured cities', () => {
    const { service } = setup();

    const copies = service
      .generate(realStations, 2 + DEMO_STATIONS_CONFIG.cities.length * 3)
      .slice(2);

    expect(copies.filter((station, index) => !isNearItsCity(station, index))).toEqual([]);
  });

  it('generates the same stations every time, so ids in links and favorites stay valid', () => {
    const { service } = setup();

    expect(service.generate(realStations, 500)).toEqual(service.generate(realStations, 500));
  });

  it('returns only the first real stations when the count is smaller than the list', () => {
    const { service } = setup();

    expect(service.generate(realStations, 1)).toEqual([ullern]);
  });

  it('returns an empty list when there is nothing to copy', () => {
    const { service } = setup();

    expect(service.generate([], 100)).toEqual([]);
  });
});

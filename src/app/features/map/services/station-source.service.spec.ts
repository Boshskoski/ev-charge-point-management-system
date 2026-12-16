import { TestBed } from '@angular/core/testing';
import type { GeoJSONSourceDiff, MapLibreMap } from 'maplibre-gl';
import { station, stations } from '@core/testing/station.fixtures';
import { StationSourceService } from './station-source.service';

describe('StationSourceService', () => {
  const [ullern, majorstua] = stations({ id: 1 }, { id: 2 });

  function setup({ sourceExists = true } = {}) {
    const source = {
      updateData: vi.fn<(diff: GeoJSONSourceDiff) => Promise<void>>().mockResolvedValue(undefined),
    };
    const map = { getSource: () => (sourceExists ? source : undefined) } as unknown as MapLibreMap;
    TestBed.configureTestingModule({ providers: [StationSourceService] });
    const sourceService = TestBed.inject(StationSourceService);
    const lastDiff = () => source.updateData.mock.lastCall?.[0];

    return { sourceService, map, source, lastDiff };
  }

  it('adds every station the first time', () => {
    const { sourceService, map, lastDiff } = setup();

    sourceService.update(map, [ullern, majorstua]);

    expect(lastDiff()?.remove).toEqual([]);
    expect(lastDiff()?.add).toHaveLength(2);
  });

  it('only removes the stations that left the list', () => {
    const { sourceService, map, lastDiff } = setup();
    sourceService.update(map, [ullern, majorstua]);

    sourceService.update(map, [majorstua]);

    expect(lastDiff()?.remove).toEqual([1]);
    expect(lastDiff()?.add).toEqual([]);
  });

  it('only adds the stations that are new in the list', () => {
    const { sourceService, map, lastDiff } = setup();
    sourceService.update(map, [ullern, majorstua]);

    sourceService.update(map, [ullern, station({ id: 3 })]);

    expect(lastDiff()?.remove).toEqual([2]);
    expect(lastDiff()?.add).toEqual([expect.objectContaining({ id: 3 })]);
  });

  it('replaces a station whose data changed, since MapLibre removes before it adds', () => {
    const { sourceService, map, lastDiff } = setup();
    sourceService.update(map, [ullern, majorstua]);

    sourceService.update(map, [ullern, { ...majorstua, availableBoxes: 0 }]);

    expect(lastDiff()?.remove).toEqual([2]);
    expect(lastDiff()?.add).toEqual([
      expect.objectContaining({ properties: expect.objectContaining({ availableBoxes: 0 }) }),
    ]);
  });

  it('removes every station when the list becomes empty', () => {
    const { sourceService, map, lastDiff } = setup();
    sourceService.update(map, [ullern, majorstua]);

    sourceService.update(map, []);

    expect(lastDiff()?.remove).toEqual([1, 2]);
  });

  it('sends nothing when the list holds the same stations', () => {
    const { sourceService, map, source } = setup();
    sourceService.update(map, [ullern, majorstua]);
    source.updateData.mockClear();

    sourceService.update(map, [ullern, majorstua]);

    expect(source.updateData).not.toHaveBeenCalled();
  });

  it('does nothing while the map has no stations source yet', () => {
    const { sourceService, map, source } = setup({ sourceExists: false });

    sourceService.update(map, [ullern, majorstua]);

    expect(source.updateData).not.toHaveBeenCalled();
  });
});

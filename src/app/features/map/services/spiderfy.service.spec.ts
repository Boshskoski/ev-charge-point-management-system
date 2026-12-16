import { TestBed } from '@angular/core/testing';
import type { MapGeoJSONFeature, MapLibreMap } from 'maplibre-gl';
import { STATION_MAP_CONFIG } from '@features/map/constants/station-map-config.const';
import { SpiderfyService } from './spiderfy.service';

describe('SpiderfyService', () => {
  const cluster = {
    properties: { cluster_id: 3 },
    geometry: { type: 'Point', coordinates: [10.6, 60.3] },
  } as unknown as MapGeoJSONFeature;

  function setup({ expansionZoom }: { expansionZoom: number }) {
    const source = {
      getClusterExpansionZoom: vi.fn().mockResolvedValue(expansionZoom),
      getClusterLeaves: vi
        .fn()
        .mockResolvedValue([
          { properties: { chargingStationId: 1 } },
          { properties: { chargingStationId: 2 } },
        ]),
    };
    const map = {
      getSource: () => source,
      getMaxZoom: () => STATION_MAP_CONFIG.maxZoom,
      easeTo: vi.fn(),
      project: () => ({ x: 0, y: 0 }),
      unproject: () => ({ lng: 10, lat: 60 }),
    };
    TestBed.configureTestingModule({ providers: [SpiderfyService] });
    const spiderfy = TestBed.inject(SpiderfyService);
    const clickCluster = () => spiderfy.expandCluster(map as unknown as MapLibreMap, cluster);
    const spiderFeatures = () => spiderfy.features().features;

    return { spiderfy, map, source, clickCluster, spiderFeatures };
  }

  describe('a cluster that splits up within the max zoom', () => {
    it('zooms in on the cluster to the zoom where it splits', async () => {
      const { map, clickCluster } = setup({ expansionZoom: 13 });

      await clickCluster();

      expect(map.easeTo).toHaveBeenCalledExactlyOnceWith({
        center: { lng: 10.6, lat: 60.3 },
        zoom: 13,
      });
    });

    it('does not spread the stations out', async () => {
      const { clickCluster, spiderFeatures } = setup({ expansionZoom: 13 });

      await clickCluster();

      expect(spiderFeatures()).toHaveLength(0);
    });
  });

  describe('a cluster that does not split up by zooming', () => {
    const beyondMaxZoom = STATION_MAP_CONFIG.maxZoom + 1;

    it('spreads its stations out with a leg and a point each, without zooming', async () => {
      const { map, clickCluster, spiderFeatures } = setup({ expansionZoom: beyondMaxZoom });

      await clickCluster();

      expect(map.easeTo).not.toHaveBeenCalled();
      expect(spiderFeatures()).toHaveLength(4);
    });

    it('closes on a second click on the same cluster', async () => {
      const { source, clickCluster, spiderFeatures } = setup({ expansionZoom: beyondMaxZoom });

      await clickCluster();
      await clickCluster();

      expect(spiderFeatures()).toHaveLength(0);
      expect(source.getClusterLeaves).toHaveBeenCalledOnce();
    });

    it('closes on request', async () => {
      const { spiderfy, clickCluster, spiderFeatures } = setup({ expansionZoom: beyondMaxZoom });
      await clickCluster();

      spiderfy.close();

      expect(spiderFeatures()).toHaveLength(0);
    });
  });
});

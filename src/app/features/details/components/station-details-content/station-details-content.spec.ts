import { ResourceStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { station } from '@core/testing/station.fixtures';
import { FavoriteChargePoint } from '@features/details/models/ui/favorite-charge-point.ui';
import { stationDetails } from '@features/details/testing/station-details.fixtures';
import { ariaOf } from '@shared/testing/ionic.fixtures';
import { StationDetailsContent } from './station-details-content';

describe('StationDetailsContent', () => {
  const ullern = station({ id: 1 });
  const details = stationDetails();
  const [zaptec, aura] = details.chargingPoints;

  interface Options {
    status?: ResourceStatus;
    favoriteStationIds?: number[];
    favoriteChargePoints?: FavoriteChargePoint[];
  }

  async function setup({ status = 'resolved', favoriteStationIds = [], favoriteChargePoints = [] }: Options = {}) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular({})] });
    const fixture = TestBed.createComponent(StationDetailsContent);
    fixture.componentRef.setInput('view', {
      station: ullern,
      details: status === 'resolved' ? details : undefined,
      status,
    });
    fixture.componentRef.setInput('favoriteStationIdSet', new Set(favoriteStationIds));
    fixture.componentRef.setInput('favoriteChargePoints', favoriteChargePoints);

    const outputs = {
      retry: vi.fn(),
      closed: vi.fn(),
      stationFavoriteToggled: vi.fn(),
      chargePointFavoriteToggled: vi.fn(),
    };
    fixture.componentInstance.retry.subscribe(outputs.retry);
    fixture.componentInstance.closed.subscribe(outputs.closed);
    fixture.componentInstance.stationFavoriteToggled.subscribe(outputs.stationFavoriteToggled);
    fixture.componentInstance.chargePointFavoriteToggled.subscribe(
      outputs.chargePointFavoriteToggled,
    );
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const shows = (selector: string) => element.querySelector(selector) !== null;
    const click = (selector: string) => element.querySelector<HTMLElement>(selector)!.click();
    const stationHeart = () => ariaOf(element.querySelector('.panel-favorite')!, 'aria-pressed');
    const chargePointHearts = () =>
      Array.from(element.querySelectorAll('.charge-point__favorite'), (heart) =>
        ariaOf(heart, 'aria-pressed'),
      );

    return { shows, click, stationHeart, chargePointHearts, ...outputs };
  }

  describe('with the details loaded', () => {
    it('shows every section of the station', async () => {
      const { shows } = await setup({ status: 'resolved' });

      expect(shows('app-station-details-header')).toBe(true);
      expect(shows('app-station-details-availability')).toBe(true);
      expect(shows('app-station-details-pricing')).toBe(true);
      expect(shows('app-station-details-charge-points')).toBe(true);
      expect(shows('app-station-details-support')).toBe(true);
    });

    it('shows no error notice', async () => {
      const { shows } = await setup({ status: 'resolved' });

      expect(shows('app-station-details-notice')).toBe(false);
    });
  });

  describe('when the details fail', () => {
    it('still shows what the station list knows: header, address and availability', async () => {
      const { shows } = await setup({ status: 'error' });

      expect(shows('app-station-details-header')).toBe(true);
      expect(shows('.panel-address')).toBe(true);
      expect(shows('app-station-details-availability')).toBe(true);
    });

    it('leaves out the sections that need the details', async () => {
      const { shows } = await setup({ status: 'error' });

      expect(shows('app-station-details-pricing')).toBe(false);
      expect(shows('app-station-details-charge-points')).toBe(false);
      expect(shows('app-station-details-support')).toBe(false);
    });

    it('still lets the user make the station a favorite', async () => {
      const { shows } = await setup({ status: 'error' });

      expect(shows('.panel-favorite')).toBe(true);
    });

    it('asks to load the details again when Retry is pressed', async () => {
      const { click, retry } = await setup({ status: 'error' });

      click('[role="alert"] ion-button');

      expect(retry).toHaveBeenCalledOnce();
    });
  });

  describe('favorites', () => {
    it('presses the station heart when the station is a favorite', async () => {
      const { stationHeart } = await setup({ favoriteStationIds: [ullern.chargingStationId] });

      expect(stationHeart()).toBe('true');
    });

    it('does not press the station heart for the favorites of other stations', async () => {
      const { stationHeart } = await setup({ favoriteStationIds: [ullern.chargingStationId + 1] });

      expect(stationHeart()).toBe('false');
    });

    it('asks to toggle the station by its id', async () => {
      const { click, stationFavoriteToggled } = await setup();

      click('.panel-favorite');

      expect(stationFavoriteToggled).toHaveBeenCalledExactlyOnceWith(ullern.chargingStationId);
    });

    it('presses only the hearts of charge points that are favorites of this station', async () => {
      const { chargePointHearts } = await setup({
        favoriteChargePoints: [
          {
            chargingStationId: ullern.chargingStationId,
            chargePointId: zaptec.chargePointId,
            name: zaptec.name,
          },
          {
            chargingStationId: ullern.chargingStationId + 1,
            chargePointId: aura.chargePointId,
            name: aura.name,
          },
        ],
      });

      expect(chargePointHearts()).toEqual(['true', 'false']);
    });

    it('asks to toggle a charge point together with its station and name', async () => {
      const { click, chargePointFavoriteToggled } = await setup();

      click('.charge-point__favorite');

      expect(chargePointFavoriteToggled).toHaveBeenCalledExactlyOnceWith({
        chargingStationId: ullern.chargingStationId,
        chargePointId: zaptec.chargePointId,
        name: zaptec.name,
      });
    });
  });

  it('asks to close when the close button is pressed', async () => {
    const { click, closed } = await setup();

    click('.panel-close');

    expect(closed).toHaveBeenCalledOnce();
  });
});

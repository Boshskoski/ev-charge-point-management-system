import { station } from '@core/testing/station.fixtures';
import { DirectionsHrefPipe } from './directions-href.pipe';

describe('DirectionsHrefPipe', () => {
  function setup() {
    const pipe = new DirectionsHrefPipe();
    const directionsTo = (latitude: number, longitude: number) =>
      new URL(pipe.transform(station({ latitude, longitude })));

    return { directionsTo };
  }

  it('links to Google Maps directions', () => {
    const { directionsTo } = setup();

    const url = directionsTo(59.9, 10.7);

    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/');
    expect(url.searchParams.get('api')).toBe('1');
  });

  it('uses the station coordinates as the destination', () => {
    const { directionsTo } = setup();

    expect(directionsTo(59.9, 10.7).searchParams.get('destination')).toBe('59.9,10.7');
  });
});

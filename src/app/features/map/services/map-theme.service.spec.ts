import { TestBed } from '@angular/core/testing';
import { ThemeService } from '@shared/services/theme.service';
import { MapThemeService } from './map-theme.service';

describe('MapThemeService', () => {
  const root = document.documentElement;

  function setup({ primary = '', success = '' } = {}) {
    root.style.setProperty('--ion-color-primary', primary);
    root.style.setProperty('--ion-color-success', success);
    onTestFinished(() => {
      root.style.removeProperty('--ion-color-primary');
      root.style.removeProperty('--ion-color-success');
      root.classList.remove('ion-palette-dark');
      root.style.removeProperty('color-scheme');
      localStorage.removeItem('stations.theme.v1');
    });

    return { theme: TestBed.inject(ThemeService), mapTheme: TestBed.inject(MapThemeService) };
  }

  it('reads the marker colours from the Ionic theme variables, since WebGL cannot read CSS', () => {
    const { mapTheme } = setup({ primary: '#123456', success: ' #00ff00 ' });

    const palette = mapTheme.palette();

    expect(palette.primary).toBe('#123456');
    expect(palette.success).toBe('#00ff00');
  });

  it('follows the app theme', () => {
    const { theme, mapTheme } = setup();

    expect(mapTheme.palette().dark).toBe(theme.isDark());
  });

  it('reads the palette again when the theme is switched', () => {
    const { theme, mapTheme } = setup();
    const wasDark = mapTheme.palette().dark;

    theme.toggle();

    expect(mapTheme.palette().dark).toBe(!wasDark);
  });
});

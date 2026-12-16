import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const key = 'stations.theme.v1';
  const root = document.documentElement;

  function setup() {
    root.classList.add('ion-palette-dark');
    onTestFinished(() => {
      root.classList.remove('ion-palette-dark');
      root.style.removeProperty('color-scheme');
      localStorage.removeItem(key);
    });

    return { theme: TestBed.inject(ThemeService) };
  }

  it('starts from the palette class the page already has', () => {
    const { theme } = setup();

    expect(theme.isDark()).toBe(true);
  });

  it('switches to the light palette and color scheme', () => {
    const { theme } = setup();

    theme.toggle();

    expect(theme.isDark()).toBe(false);
    expect(root.classList).not.toContain('ion-palette-dark');
    expect(root.style.colorScheme).toBe('light');
  });

  it('switches back to the dark palette', () => {
    const { theme } = setup();

    theme.toggle();
    theme.toggle();

    expect(theme.isDark()).toBe(true);
    expect(root.classList).toContain('ion-palette-dark');
  });

  it('remembers the choice for the next visit', () => {
    const { theme } = setup();

    theme.toggle();
    expect(localStorage.getItem(key)).toBe('"light"');

    theme.toggle();
    expect(localStorage.getItem(key)).toBe('"dark"');
  });
});

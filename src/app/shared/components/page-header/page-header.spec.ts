import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { ThemeService } from '@shared/services/theme.service';
import { ariaOf } from '@shared/testing/ionic.fixtures';
import { PageHeader } from './page-header';

describe('PageHeader', () => {
  async function setup({ dark = true } = {}) {
    const isDark = signal(dark);
    const toggle = vi.fn(() => isDark.update((value) => !value));
    TestBed.configureTestingModule({
      providers: [provideIonicAngular({}), { provide: ThemeService, useValue: { isDark, toggle } }],
    });

    const fixture = TestBed.createComponent(PageHeader);
    fixture.componentRef.setInput('heading', 'Stations');
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const title = () => element.querySelector('ion-title')?.textContent?.trim();
    const themeButton = () => element.querySelector<HTMLIonButtonElement>('.page-header__theme')!;
    const themeIcon = () => themeButton().querySelector<HTMLIonIconElement>('ion-icon')?.name;
    const switchTheme = async () => {
      themeButton().click();
      await fixture.whenStable();
    };

    return { title, themeButton, themeIcon, switchTheme, toggle };
  }

  it('shows the heading as the toolbar title', async () => {
    const { title } = await setup();

    expect(title()).toBe('Stations');
  });

  it('offers the light theme with a sun while the theme is dark', async () => {
    const { themeButton, themeIcon } = await setup({ dark: true });

    expect(ariaOf(themeButton(), 'aria-label')).toBe('Switch to light theme');
    expect(themeIcon()).toBe('sunny');
  });

  it('offers the dark theme with a moon while the theme is light', async () => {
    const { themeButton, themeIcon } = await setup({ dark: false });

    expect(ariaOf(themeButton(), 'aria-label')).toBe('Switch to dark theme');
    expect(themeIcon()).toBe('moon');
  });

  it('switches the theme when the theme button is pressed', async () => {
    const { switchTheme, toggle, themeIcon } = await setup({ dark: true });

    await switchTheme();

    expect(toggle).toHaveBeenCalledOnce();
    expect(themeIcon()).toBe('moon');
  });
});

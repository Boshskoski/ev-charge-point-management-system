import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { funnel } from 'ionicons/icons';
import { ViewportService } from '@shared/services/viewport.service';
import { ariaOf } from '@shared/testing/ionic.fixtures';
import { ToolbarPanelButton } from './toolbar-panel-button';

describe('ToolbarPanelButton', () => {
  async function setup({ count = 0, expanded = false, desktopScreen = true } = {}) {
    addIcons({ funnel });
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({}),
        { provide: ViewportService, useValue: { isDesktopScreen: signal(desktopScreen) } },
      ],
    });
    const fixture = TestBed.createComponent(ToolbarPanelButton);
    fixture.componentRef.setInput('label', 'Filters');
    fixture.componentRef.setInput('icon', 'funnel');
    fixture.componentRef.setInput('triggerId', 'filters-trigger');
    fixture.componentRef.setInput('countLabel', 'active');
    fixture.componentRef.setInput('badgeColor', 'success');
    fixture.componentRef.setInput('count', count);
    fixture.componentRef.setInput('expanded', expanded);

    const pressed = vi.fn();
    fixture.componentInstance.pressed.subscribe(pressed);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const button = () => element.querySelector<HTMLIonButtonElement>('ion-button')!;
    const text = () => button().textContent?.trim();
    const accessibleName = () => ariaOf(button(), 'aria-label');
    const icon = () => button().querySelector('ion-icon');
    const badge = () => element.querySelector<HTMLIonBadgeElement>('ion-badge');
    const chevron = () => element.querySelector('.toolbar-panel-button__chevron');

    return { button, text, accessibleName, icon, badge, chevron, pressed };
  }

  it('shows the icon, the label and a chevron', async () => {
    const { icon, text, chevron } = await setup();

    expect(icon()?.getAttribute('name')).toBe('funnel');
    expect(text()).toBe('Filters');
    expect(chevron()).not.toBeNull();
  });

  it('shows no badge while the count is 0', async () => {
    const { badge, accessibleName } = await setup();

    expect(badge()).toBeNull();
    expect(accessibleName()).toBe('Filters');
  });

  it('shows the count in a coloured badge and in the accessible name', async () => {
    const { badge, accessibleName } = await setup({ count: 3 });

    expect(badge()?.textContent?.trim()).toBe('3');
    expect(badge()?.color).toBe('success');
    expect(accessibleName()).toBe('Filters, 3 active');
  });

  it('is the trigger that opens its panel', async () => {
    const { button } = await setup();

    expect(button().id).toBe('filters-trigger');
    expect(ariaOf(button(), 'aria-expanded')).toBe('false');
  });

  it('marks itself as expanded and turns the chevron while the panel is open', async () => {
    const { button, chevron } = await setup({ expanded: true });

    expect(ariaOf(button(), 'aria-expanded')).toBe('true');
    expect(chevron()?.classList).toContain('toolbar-panel-button__chevron--open');
  });

  it('shows only the icon and the badge when the toolbar is narrow', async () => {
    const { icon, text, chevron } = await setup({ count: 1, desktopScreen: false });

    expect(icon()?.getAttribute('slot')).toBe('icon-only');
    expect(text()).toBe('1');
    expect(chevron()).toBeNull();
  });

  it('emits when pressed', async () => {
    const { button, pressed } = await setup();

    button().click();

    expect(pressed).toHaveBeenCalledOnce();
  });
});

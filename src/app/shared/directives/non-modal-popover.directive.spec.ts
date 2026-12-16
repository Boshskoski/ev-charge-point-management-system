import { TestBed } from '@angular/core/testing';
import { NonModalPopover } from './non-modal-popover.directive';

describe('NonModalPopover', () => {
  async function setup() {
    const fixture = TestBed.createDirective(NonModalPopover, { tagName: 'ion-popover' });
    await fixture.whenStable();

    const popover = fixture.nativeElement as HTMLIonPopoverElement;
    popover.setAttribute('aria-modal', 'true');
    const dismiss = vi.fn().mockResolvedValue(true);
    popover.dismiss = dismiss;
    const presented = () => popover.dispatchEvent(new CustomEvent('didPresent'));

    return { popover, dismiss, presented };
  }

  it('leaves the map usable: no backdrop and no focus trap', async () => {
    const { popover } = await setup();

    expect(popover.showBackdrop).toBe(false);
    expect(popover.focusTrap).toBe(false);
  });

  it('lets clicks pass around its content', async () => {
    const { popover } = await setup();

    expect(popover.classList).toContain('non-modal-popover');
  });

  it('keeps the aria-modal of Ionic until the popover is shown', async () => {
    const { popover } = await setup();

    expect(popover.getAttribute('aria-modal')).toBe('true');
  });

  it('tells screen readers that the page behind it is still usable once shown', async () => {
    const { popover, presented } = await setup();

    presented();

    expect(popover.getAttribute('aria-modal')).toBe('false');
  });

  it('closes when the window is resized, because Ionic positions a popover only when it opens', async () => {
    const { dismiss } = await setup();

    window.dispatchEvent(new Event('resize'));

    expect(dismiss).toHaveBeenCalledOnce();
  });
});

import { TestBed } from '@angular/core/testing';
import { ViewportService } from './viewport.service';

describe('ViewportService', () => {
  const MOBILE_SCREEN = '(width < 48rem)';
  const DESKTOP_SCREEN = '(width >= 64rem)';

  class FakeMediaQuery extends EventTarget {
    constructor(public matches: boolean) {
      super();
    }

    change(matches: boolean): void {
      this.matches = matches;
      this.dispatchEvent(Object.assign(new Event('change'), { matches }));
    }
  }

  interface Options {
    mobileScreen?: boolean;
    desktopScreen?: boolean;
    windowHeight?: number;
    visual?: { offsetTop: number; height: number } | null;
  }

  function setup({
    mobileScreen = false,
    desktopScreen = true,
    windowHeight = 800,
    visual = { offsetTop: 0, height: 700 },
  }: Options = {}) {
    const queries: Record<string, FakeMediaQuery> = {
      [MOBILE_SCREEN]: new FakeMediaQuery(mobileScreen),
      [DESKTOP_SCREEN]: new FakeMediaQuery(desktopScreen),
    };
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => queries[query] as unknown as MediaQueryList,
    );
    const innerHeight = vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(windowHeight);
    const visualViewport = visual && Object.assign(new EventTarget(), visual);
    vi.spyOn(window, 'visualViewport', 'get').mockReturnValue(
      visualViewport as unknown as VisualViewport,
    );
    const viewport = TestBed.inject(ViewportService);

    const resizeTo = (width: 'mobile' | 'tablet' | 'desktop') => {
      queries[MOBILE_SCREEN].change(width === 'mobile');
      queries[DESKTOP_SCREEN].change(width === 'desktop');
    };
    const resizeWindowTo = (height: number) => {
      innerHeight.mockReturnValue(height);
      window.dispatchEvent(new Event('resize'));
    };
    const keyboardChanges = (
      change: { offsetTop?: number; height?: number },
      event: 'resize' | 'scroll',
    ) => {
      Object.assign(visualViewport!, change);
      visualViewport!.dispatchEvent(new Event(event));
    };

    return { viewport, resizeTo, resizeWindowTo, keyboardChanges };
  }

  describe('breakpoints', () => {
    it('starts as a mobile screen when the page opens on a narrow screen', () => {
      const { viewport } = setup({ mobileScreen: true, desktopScreen: false });

      expect(viewport.isMobileScreen()).toBe(true);
      expect(viewport.isDesktopScreen()).toBe(false);
    });

    it('starts as a desktop screen when the page opens on a wide screen', () => {
      const { viewport } = setup({ mobileScreen: false, desktopScreen: true });

      expect(viewport.isMobileScreen()).toBe(false);
      expect(viewport.isDesktopScreen()).toBe(true);
    });

    it('is a mobile screen below 768px', () => {
      const { viewport, resizeTo } = setup();

      resizeTo('mobile');

      expect(viewport.isMobileScreen()).toBe(true);
      expect(viewport.isDesktopScreen()).toBe(false);
    });

    it('is neither a mobile nor a desktop screen between 768px and 1024px', () => {
      const { viewport, resizeTo } = setup({ mobileScreen: true, desktopScreen: false });

      resizeTo('tablet');

      expect(viewport.isMobileScreen()).toBe(false);
      expect(viewport.isDesktopScreen()).toBe(false);
    });

    it('is a desktop screen from 1024px', () => {
      const { viewport, resizeTo } = setup({ mobileScreen: true, desktopScreen: false });

      resizeTo('desktop');

      expect(viewport.isDesktopScreen()).toBe(true);
    });

    it('stops listening to the breakpoints when destroyed', () => {
      const { viewport, resizeTo } = setup();

      TestBed.resetTestingModule();
      resizeTo('mobile');

      expect(viewport.isMobileScreen()).toBe(false);
    });
  });

  describe('height', () => {
    it('follows the window height when the window is resized', () => {
      const { viewport, resizeWindowTo } = setup({ windowHeight: 800 });
      expect(viewport.height()).toBe(800);

      resizeWindowTo(500);

      expect(viewport.height()).toBe(500);
    });
  });

  describe('visible bottom', () => {
    it('starts at the bottom of the visual viewport', () => {
      const { viewport } = setup();

      expect(viewport.visibleBottom()).toBe(700);
    });

    it('moves up when the on-screen keyboard opens', () => {
      const { viewport, keyboardChanges } = setup();

      keyboardChanges({ height: 420 }, 'resize');

      expect(viewport.visibleBottom()).toBe(420);
    });

    it('adds the scroll offset when the keyboard scrolls the page', () => {
      const { viewport, keyboardChanges } = setup();

      keyboardChanges({ height: 420, offsetTop: 80 }, 'scroll');

      expect(viewport.visibleBottom()).toBe(500);
    });

    it('uses the window height when the browser has no visual viewport', () => {
      const { viewport } = setup({ windowHeight: 640, visual: null });

      expect(viewport.visibleBottom()).toBe(640);
    });

    it('stops listening to the keyboard when destroyed', () => {
      const { viewport, keyboardChanges } = setup();

      TestBed.resetTestingModule();
      keyboardChanges({ height: 420 }, 'resize');

      expect(viewport.visibleBottom()).toBe(700);
    });
  });
});

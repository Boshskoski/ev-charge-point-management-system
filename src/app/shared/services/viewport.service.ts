import { DestroyRef, inject, Service, Signal, signal } from '@angular/core';

@Service()
export class ViewportService {
  private static readonly MOBILE_SCREEN_QUERY = '(width < 48rem)';
  private static readonly DESKTOP_SCREEN_QUERY = '(width >= 64rem)';

  private readonly destroyRef = inject(DestroyRef);

  readonly isMobileScreen = this.track(ViewportService.MOBILE_SCREEN_QUERY);
  readonly isDesktopScreen = this.track(ViewportService.DESKTOP_SCREEN_QUERY);
  readonly height = this.observe(window, ['resize'], () => window.innerHeight);
  readonly visibleBottom = this.observe(window.visualViewport ?? window, ['resize', 'scroll'], () =>
    this.readVisibleBottom(),
  );

  private track(mediaQuery: string): Signal<boolean> {
    const query = window.matchMedia(mediaQuery);
    const matches = signal(query.matches);
    const onChange = (event: MediaQueryListEvent): void => matches.set(event.matches);
    query.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
    return matches.asReadonly();
  }

  private observe(target: EventTarget, events: readonly string[], read: () => number): Signal<number> {
    const value = signal(read());
    const onChange = (): void => value.set(read());
    events.forEach((event) => target.addEventListener(event, onChange));
    this.destroyRef.onDestroy(() =>
      events.forEach((event) => target.removeEventListener(event, onChange)),
    );
    return value.asReadonly();
  }

  private readVisibleBottom(): number {
    const visual = window.visualViewport;
    return visual ? visual.offsetTop + visual.height : window.innerHeight;
  }
}

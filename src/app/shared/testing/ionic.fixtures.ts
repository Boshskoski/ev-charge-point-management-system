export function ariaOf(ionButton: Element, attribute: `aria-${string}`): string | null {
  return (
    ionButton.getAttribute(attribute) ??
    ionButton.shadowRoot?.querySelector('button')?.getAttribute(attribute) ??
    null
  );
}

export function nextEvent(
  target: EventTarget,
  type: 'didPresent' | 'didDismiss' | 'willPresent' | 'ionChange',
): Promise<Event> {
  return new Promise((resolve) => target.addEventListener(type, resolve, { once: true }));
}

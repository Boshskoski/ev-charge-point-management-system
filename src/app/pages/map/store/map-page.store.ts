import { Service, signal } from '@angular/core';
import { MapFocus } from '@features/map/models/ui/map-focus.ui';
import { MapPanel } from '@pages/map/types/map-panel.type';

@Service()
export class MapPageStore {
  private readonly panel = signal<MapPanel | undefined>(undefined);
  private readonly focusTarget = signal<MapFocus | undefined>(undefined);

  readonly focus = this.focusTarget.asReadonly();

  isPanelOpen(panel: MapPanel): boolean {
    return this.panel() === panel;
  }

  openPanel(panel: MapPanel): void {
    this.panel.set(panel);
  }

  closePanel(): void {
    this.panel.set(undefined);
  }

  setPanelOpen(panel: MapPanel, open: boolean): void {
    if (open) {
      this.openPanel(panel);
    } else if (this.isPanelOpen(panel)) {
      this.closePanel();
    }
  }

  focusOn({ latitude, longitude }: MapFocus): void {
    this.focusTarget.set({ latitude, longitude });
  }
}

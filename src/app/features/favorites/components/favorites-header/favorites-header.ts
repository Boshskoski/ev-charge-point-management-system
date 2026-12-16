import { Component, inject, signal } from '@angular/core';
import { AlertButton, IonAlert, IonButton, IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { FavoritesStore } from '@features/favorites/store/favorites.store';

@Component({
  selector: 'app-favorites-header',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonAlert],
  templateUrl: './favorites-header.html',
})
export class FavoritesHeader {
  protected readonly favoritesStore = inject(FavoritesStore);
  protected readonly confirmOpen = signal(false);
  protected readonly confirmButtons: readonly AlertButton[] = [
    { text: 'Cancel', role: 'cancel' },
    { text: 'Remove all', role: 'destructive', handler: () => this.favoritesStore.clearAll() },
  ];
}

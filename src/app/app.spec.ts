import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { App } from './app';

describe('App', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideIonicAngular({})] });
    const element = TestBed.createComponent(App).nativeElement as HTMLElement;

    const routerOutlet = () => element.querySelector('ion-app ion-router-outlet');

    return { routerOutlet };
  }

  it('renders the Ionic shell with a router outlet', () => {
    const { routerOutlet } = setup();

    expect(routerOutlet()).not.toBeNull();
  });
});

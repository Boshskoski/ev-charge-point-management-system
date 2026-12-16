import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ViewportService } from '@shared/services/viewport.service';
import { StationDetailsLayoutService } from './station-details-layout.service';

describe('StationDetailsLayoutService', () => {
  function setup({ desktop = true, height = 800 } = {}) {
    const screenHeight = signal(height);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ViewportService,
          useValue: { isMobileScreen: signal(!desktop), height: screenHeight },
        },
      ],
    });

    return { layout: TestBed.inject(StationDetailsLayoutService), screenHeight };
  }

  it('covers the side panel and its margins on the left on desktop', () => {
    const { layout } = setup({ desktop: true });

    expect(layout.insets()).toEqual({ left: 432, bottom: 0 });
  });

  it('covers the part of the screen the details sheet opens to on mobile', () => {
    const { layout } = setup({ desktop: false, height: 800 });

    expect(layout.insets()).toEqual({ left: 0, bottom: 320 });
  });

  it('follows the screen height on mobile', () => {
    const { layout, screenHeight } = setup({ desktop: false, height: 800 });

    screenHeight.set(667);

    expect(layout.insets()).toEqual({ left: 0, bottom: 267 });
  });
});

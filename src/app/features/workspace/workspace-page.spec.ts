import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NgxMapLibreGLImports } from '@maplibre/ngx-maplibre-gl';
import { provideNzNativeDateAdapter } from 'ng-zorro-antd/core/time';
import { vi } from 'vitest';
import { routes } from '../../app.routes';
import { SpatialDataService } from '../../core/services/spatial-data.service';
import { WorkspacePage } from './workspace-page';

describe('Title parcel map link', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideNzNativeDateAdapter({ locale: 'en-US' })],
    }).overrideComponent(WorkspacePage, {
      remove: { imports: [NgxMapLibreGLImports] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    vi.spyOn(TestBed.inject(SpatialDataService), 'load').mockResolvedValue(undefined);
  });

  it('uses the requested title case for route page headings', async () => {
    const harness = await RouterTestingHarness.create('/map');
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toBe(
      'GIS Title and Tenure Explorer',
    );
  });

  it('toggles the parcel overlay without hiding the national overview', async () => {
    TestBed.inject(SpatialDataService).featureCollection.set({
      type: 'FeatureCollection',
      features: [],
    });
    const harness = await RouterTestingHarness.create('/map');
    const visibility = (id: string) =>
      harness.routeDebugElement!.query((node) => node.attributes['id'] === id).properties['layout']
        .visibility;
    const toggle = Array.from(harness.routeNativeElement!.querySelectorAll('label')).find(
      (label) => label.textContent.trim() === 'Hub Parcels',
    );
    expect(visibility('parcel-fill')).toBe('visible');
    toggle!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(visibility('parcel-fill')).toBe('none');
    expect(visibility('overview-fill')).toBe('visible');
  });

  it('selects the exact lot and fits every polygon after the map data arrives', async () => {
    const harness = await RouterTestingHarness.create('/titles/CT%202106');
    const tab = Array.from(
      harness.routeNativeElement!.querySelectorAll<HTMLElement>('[role="tab"]'),
    ).find((button) => button.textContent.trim() === 'Parcel and Plan');
    tab!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const link = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a[href*="/map?"]')!;
    expect(link.textContent).toContain('Zoom to Lot 1');
    await harness.navigateByUrl(link.getAttribute('href')!);
    expect(TestBed.inject(Router).url).toBe('/map?parcel=parcel:suva:17771');

    const properties = { layer: 'parcel', oid: 17771, lot: '1', tenure: 'Freehold' };
    const first = [
      [178.4, -18.2],
      [178.41, -18.2],
      [178.41, -18.19],
      [178.4, -18.2],
    ];
    const second = [
      [178.42, -18.18],
      [178.43, -18.18],
      [178.43, -18.17],
      [178.42, -18.18],
    ];
    TestBed.inject(SpatialDataService).featureCollection.set({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { ...properties, hub: 'nadi' },
          geometry: { type: 'Polygon', coordinates: [first] },
        },
        {
          type: 'Feature',
          properties: { ...properties, hub: 'suva' },
          geometry: { type: 'MultiPolygon', coordinates: [[first], [second]] },
        },
      ],
    });
    harness.detectChanges();
    const map = harness.routeDebugElement!.query((node) => node.name === 'mgl-map');
    expect(map.properties['fitBounds'].toArray()).toEqual([
      [178.4, -18.2],
      [178.43, -18.17],
    ]);
    expect(harness.routeNativeElement!.querySelector('.inspector')?.textContent).toContain(
      'CT 2106',
    );
  });

  it('does not select an unrelated lot for an unknown reference', async () => {
    TestBed.inject(SpatialDataService).featureCollection.set({
      type: 'FeatureCollection',
      features: [],
    });
    const harness = await RouterTestingHarness.create('/map?parcel=parcel:suva:999999');
    expect(harness.routeNativeElement!.textContent).toContain('could not be located');
    expect(harness.routeNativeElement!.querySelector('.map-folio')).toBeNull();
  });
});

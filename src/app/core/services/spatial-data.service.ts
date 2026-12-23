import { computed, signal, Service } from '@angular/core';
import type { GeoJSONSourceSpecification } from 'maplibre-gl';

type SpatialFeatureCollection = Extract<
  GeoJSONSourceSpecification['data'],
  { type: 'FeatureCollection' }
>;

interface SpatialMetadata {
  title?: string;
  notice?: string;
  hubs?: Array<{
    id: string;
    label: string;
    center: [number, number];
    zoom: number;
    parcelCount?: number;
    titleRefCount?: number;
  }>;
  featureCounts?: Record<string, number>;
  [key: string]: unknown;
}

interface SpatialPayload {
  type: 'FeatureCollection';
  features: unknown[];
  metadata?: SpatialMetadata;
}

function isSpatialPayload(value: unknown): value is SpatialPayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'FeatureCollection' &&
    'features' in value &&
    Array.isArray(value.features)
  );
}

@Service()
export class SpatialDataService {
  readonly loading = signal(false);
  readonly featureCollection = signal<SpatialFeatureCollection | null>(null);
  readonly metadata = signal<SpatialMetadata | null>(null);
  readonly error = signal<string | null>(null);
  readonly featureCount = computed(() => this.featureCollection()?.features.length ?? 0);

  async load(): Promise<void> {
    if (this.featureCollection() || this.loading()) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    try {
      const url = new URL('tdis-spatial.geojson', document.baseURI);
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Spatial data request failed with HTTP ${response.status}.`);
      }

      const payload: unknown = await response.json();
      if (!isSpatialPayload(payload)) {
        throw new Error('Spatial data is not a GeoJSON FeatureCollection.');
      }

      this.featureCollection.set(payload as SpatialFeatureCollection);
      this.metadata.set(payload.metadata ?? null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Spatial data failed to load.';
      this.error.set(message);
      throw error;
    } finally {
      this.loading.set(false);
    }
  }
}

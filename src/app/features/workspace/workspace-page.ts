import { formatDate } from '@angular/common';
import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgxMapLibreGLImports } from '@maplibre/ngx-maplibre-gl';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzListModule } from 'ng-zorro-antd/list';
import { NzProgressModule } from 'ng-zorro-antd/progress';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzStatisticModule } from 'ng-zorro-antd/statistic';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzTimelineModule } from 'ng-zorro-antd/timeline';
import {
  LngLatBounds,
  type FilterSpecification,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';
import {
  DEALING_TYPES,
  TENURE_TYPES,
  type ConsentOutcome,
  type Dealing,
  type DealingStatus,
  type DealingType,
  type Document,
  type RedactedTitleView,
  type Search,
  type TdisSpatialProperties,
} from '../../core/models';
import { AuditService } from '../../core/services/audit.service';
import { ClockService } from '../../core/services/clock.service';
import { FeeCalculatorService } from '../../core/services/fee-calculator.service';
import { RedactionService } from '../../core/services/redaction.service';
import { RegistryStoreService } from '../../core/services/registry-store.service';
import { SessionService } from '../../core/services/session.service';
import { SpatialDataService } from '../../core/services/spatial-data.service';
import { TitleSnapshotService } from '../../core/services/title-snapshot.service';
import { WorkflowService } from '../../core/services/workflow.service';
import { GovernmentMarks } from '../../shared/components/government-marks';
import {
  formatFijiTimestamp,
  formatFjd,
  formatRoleLabel,
  formatTitleText,
} from '../../shared/utils/formatters';
import type { TitleSnapshot } from '../../core/services/title-snapshot.service';

type PageKind =
  | 'dashboard'
  | 'map'
  | 'titles'
  | 'title-folio'
  | 'lodgement'
  | 'workflow'
  | 'dealing'
  | 'searches'
  | 'registers'
  | 'digitisation'
  | 'audit'
  | 'public';

type QueueFilter = 'my-role' | 'all-active' | 'blocked' | 'queries' | 'registered';

const PAGE_TITLES: Record<PageKind, string> = {
  dashboard: 'Registrar Overview',
  map: 'GIS Title and Tenure Explorer',
  titles: 'Title Register',
  'title-folio': 'Title Folio',
  lodgement: 'Counter Lodgement',
  workflow: 'Officer Workflow Queue',
  dealing: 'Dealing Examination',
  searches: 'SOP-004 Search Workbench',
  registers: 'Other Statutory Registers',
  digitisation: 'Digitisation and Legacy Migration',
  audit: 'Session Audit Trail',
  public: 'Public Portal',
};

const HUBS = [
  { id: 'national', label: 'Fiji', center: [178.4, -17.6] as [number, number], zoom: 7.2 },
  { id: 'suva', label: 'Suva', center: [178.445, -18.129] as [number, number], zoom: 13 },
  { id: 'nadi', label: 'Nadi', center: [177.439, -17.776] as [number, number], zoom: 12.5 },
  { id: 'labasa', label: 'Labasa', center: [179.37, -16.434] as [number, number], zoom: 12.5 },
];

const DEMO_NOW_ISO = '2026-12-23T09:00:00+12:00';
const DEMO_CGT_DATE = DEMO_NOW_ISO.slice(0, 10);

@Component({
  imports: [
    GovernmentMarks,
    RouterLink,
    NgxMapLibreGLImports,
    FormField,
    NzAlertModule,
    NzBadgeModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzDescriptionsModule,
    NzInputModule,
    NzListModule,
    NzProgressModule,
    NzRadioModule,
    NzSelectModule,
    NzSpinModule,
    NzStatisticModule,
    NzTableModule,
    NzTabsModule,
    NzTagModule,
    NzTimelineModule,
  ],
  selector: 'tdis-workspace-page',
  templateUrl: './workspace-page.html',
})
export class WorkspacePage implements OnInit {
  protected readonly page: PageKind;
  protected readonly pageTitle: string;
  protected readonly session = inject(SessionService);
  protected readonly store = inject(RegistryStoreService);
  protected readonly spatial = inject(SpatialDataService);
  protected readonly dealingTypes = DEALING_TYPES;
  protected readonly hubs = HUBS;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly clock = inject(ClockService);
  private readonly audit = inject(AuditService);
  private readonly fees = inject(FeeCalculatorService);
  private readonly redaction = inject(RedactionService);
  private readonly snapshots = inject(TitleSnapshotService);
  private readonly workflow = inject(WorkflowService);

  protected readonly message = signal('');
  protected readonly query = form(signal(''));
  protected readonly publicTrackingReference = form(signal(''));
  protected readonly publicTitleQuery = form(signal(''));
  protected readonly publicStatusResult =
    signal<ReturnType<RedactionService['publicStatus']>>(null);
  protected readonly publicTitleResult = signal<RedactedTitleView | null>(null);
  protected readonly asAtInput = form(signal(new Date(DEMO_NOW_ISO.slice(0, 16))));
  protected readonly selectedMapFeature = signal<TdisSpatialProperties | null>(null);
  protected readonly mapCenter = signal<[number, number] | undefined>(HUBS[0].center);
  protected readonly mapZoom = signal<number | undefined>(HUBS[0].zoom);
  protected readonly lotBounds = signal<LngLatBounds | undefined>(undefined);
  protected readonly layers = form(
    signal({
      overview: true,
      parcels: true,
      foreshore: true,
      itaukeiLeases: true,
    }),
  );
  protected readonly mapSearch = form(signal(''));
  protected readonly queueFilter = form(signal<QueueFilter>('my-role'));
  protected readonly lodgement = form(
    signal({
      dealingType: 'Transfer (freehold)' as DealingType,
      titleId: 'TTL-DEMO-FREEHOLD',
      witnessQualified: true,
      correctnessClauseSigned: true,
    }),
  );
  protected readonly reversalReason = form(signal('Demonstration reversal'));

  protected readonly currentTitles = computed(() =>
    this.store.titles().filter((title) => title.valid_to === null),
  );
  protected readonly filteredTitles = computed(() => {
    const term = this.query().value().trim().toLowerCase();
    return this.currentTitles().filter((title) => {
      if (!term) {
        return true;
      }
      const parcel = this.store.parcels().find((item) => item.title_id === title.title_id);
      const owner = this.store
        .registeredProprietors()
        .find((item) => item.title_id === title.title_id && item.valid_to === null);
      return [
        title.title_number,
        title.land_description,
        title.tenure_type,
        parcel?.lot_number,
        parcel?.dp_number,
        owner?.name_as_registered,
      ]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLowerCase().includes(term));
    });
  });
  protected readonly queueDealings = computed(() => {
    const dealings = this.store.dealings();
    switch (this.queueFilter().value()) {
      case 'my-role': {
        const userId = this.session.activeUser().user_id;
        return dealings.filter((dealing) => dealing.assigned_officer_id === userId);
      }
      case 'blocked':
        return dealings.filter(
          (dealing) =>
            !['Registered', 'Rejected', 'Returned', 'Cancelled'].includes(dealing.status) &&
            this.workflow.evaluate(dealing).blockers.length > 0,
        );
      case 'queries':
        return dealings.filter((dealing) => dealing.status === 'Queries raised');
      case 'registered':
        return dealings.filter((dealing) => dealing.status === 'Registered');
      case 'all-active':
        return dealings.filter(
          (dealing) =>
            !['Registered', 'Rejected', 'Returned', 'Cancelled'].includes(dealing.status),
        );
    }
    return [];
  });
  protected readonly activeDealing = computed(() => {
    const id = this.route.snapshot.paramMap.get('dealingId');
    return id ? (this.store.dealings().find((dealing) => dealing.dealing_id === id) ?? null) : null;
  });
  protected readonly selectedTitle = computed(() => {
    const titleNumber = this.route.snapshot.paramMap.get('titleNumber');
    return titleNumber
      ? (this.currentTitles().find((title) => title.title_number === titleNumber) ?? null)
      : (this.currentTitles()[0] ?? null);
  });
  protected readonly titleSnapshot = computed<TitleSnapshot | null>(() => {
    const title = this.selectedTitle();
    if (!title) {
      return null;
    }
    return this.snapshots.atDate(title.title_id, this.asAtIso());
  });
  protected readonly titleRows = computed(() =>
    this.filteredTitles().map((title) => ({
      title,
      parcel: this.store.parcels().find((parcel) => parcel.title_id === title.title_id),
      owner: this.store
        .registeredProprietors()
        .find((row) => row.title_id === title.title_id && row.valid_to === null),
      caveat: this.store
        .caveats()
        .some(
          (row) =>
            row.title_id === title.title_id && row.status === 'Registered' && row.valid_to === null,
        ),
    })),
  );
  protected readonly evaluation = computed(() => {
    const dealing = this.activeDealing();
    return dealing ? this.workflow.evaluate(dealing) : null;
  });
  protected readonly feeQuote = computed(() => {
    const dealing = this.draftDealing();
    return this.fees.quote(dealing);
  });
  protected readonly draftDealing = computed<Dealing>(() => {
    const draft = this.lodgement().value();
    const title = this.store.titles().find((item) => item.title_id === draft.titleId);
    const lodger = this.store.parties()[0];
    const transferee = this.store.parties()[1];
    return {
      dealing_id: 'DRAFT',
      dealing_no: 'DRAFT',
      dealing_type: draft.dealingType,
      title_ids: title ? [title.title_id] : [],
      lodgement_id: 'DRAFT',
      lodgement_datetime: DEMO_NOW_ISO,
      lodgement_slip_no: 'DRAFT',
      tracking_reference: 'DRAFT',
      instrument_date: '2026-12-23',
      execution_date: '2026-12-23',
      execution_witness_qualified: draft.witnessQualified,
      lta_correctness_clause_signed: draft.correctnessClauseSigned,
      solicitor_witnessed: true,
      lodger_party_id: lodger?.party_id ?? '',
      party_ids: [lodger?.party_id, transferee?.party_id].filter((id): id is string => Boolean(id)),
      consideration_amount_cents: 25_000_000,
      status: 'Received',
      document_ids: [],
    };
  });
  protected readonly dashboardStats = computed(() => {
    const dealings = this.store.dealings();
    return [
      {
        label: 'Active lodgements',
        value: dealings.filter(
          (item) => !['Registered', 'Rejected', 'Returned', 'Cancelled'].includes(item.status),
        ).length,
      },
      {
        label: 'Registered today',
        value: dealings.filter((item) => item.status === 'Registered').length,
      },
      {
        label: 'Awaiting consent',
        value: dealings.filter((item) => item.status === 'Awaiting consent').length,
      },
      {
        label: 'Active caveats',
        value: this.store
          .caveats()
          .filter((item) => item.status === 'Registered' && item.valid_to === null).length,
      },
      { label: 'Average turnaround', value: '2.4 days' },
      {
        label: 'Illustrative revenue',
        value: formatFjd(
          this.store
            .feeRecords()
            .filter((item) => !item.reversal_reason)
            .reduce((sum, item) => sum + item.total_cents, 0),
        ),
      },
    ];
  });
  protected readonly selectedParcel = computed(() => {
    const feature = this.selectedMapFeature();
    if (!feature) {
      return null;
    }
    return (
      this.store
        .parcels()
        .find(
          (parcel) => parcel.geometry_ref === `${feature.layer}:${feature.hub}:${feature.oid}`,
        ) ?? null
    );
  });
  protected readonly selectedParcelTitle = computed(() => {
    const parcel = this.selectedParcel();
    return parcel
      ? (this.store.titles().find((title) => title.title_id === parcel.title_id) ?? null)
      : null;
  });
  protected readonly selectedMapProprietors = computed(() => {
    const titleId = this.selectedParcelTitle()?.title_id;
    return titleId
      ? this.store
          .registeredProprietors()
          .filter((row) => row.title_id === titleId && row.valid_to === null)
      : [];
  });
  protected readonly selectedMapProprietorDetails = computed(() =>
    this.selectedMapProprietors().map((row) => ({
      row,
      party: this.store.parties().find((party) => party.party_id === row.party_id),
    })),
  );
  protected readonly selectedMapInterests = computed(() => {
    const titleId = this.selectedParcelTitle()?.title_id;
    return titleId
      ? this.store
          .interests()
          .filter(
            (row) =>
              row.title_id === titleId && row.valid_to === null && row.status === 'Registered',
          )
          .sort(
            (left, right) =>
              left.registration_datetime.localeCompare(right.registration_datetime) ||
              left.priority_no - right.priority_no,
          )
      : [];
  });
  protected readonly selectedMapCaveats = computed(() => {
    const titleId = this.selectedParcelTitle()?.title_id;
    return titleId
      ? this.store
          .caveats()
          .filter(
            (row) =>
              row.title_id === titleId && row.valid_to === null && row.status === 'Registered',
          )
      : [];
  });
  protected readonly selectedMapPerson = computed(() => {
    const feature = this.selectedMapFeature();
    if (!feature) {
      return null;
    }

    const proprietor = this.selectedMapProprietors()[0];
    if (proprietor) {
      const party = this.store.parties().find((row) => row.party_id === proprietor.party_id);
      return {
        label: 'Registered proprietor (fictional demo record)',
        name: proprietor.name_as_registered,
        address: proprietor.address_for_service,
        occupation: party?.occupation,
        phone: party?.phone,
        email: party?.email,
        tin: party?.tax_id_number,
        synthetic: false,
      };
    }

    if (
      feature.layer === 'tenure_overview' ||
      (feature.layer !== 'parcel' && !feature.syntheticApplicant && !feature.synthetic)
    ) {
      return null;
    }
    const people = this.store.parties().filter((party) => party.party_type === 'Natural person');
    if (people.length === 0) {
      return null;
    }
    const party = people[Math.abs(feature.oid) % people.length];
    if (!party) {
      return null;
    }
    return {
      label:
        feature.layer === 'parcel'
          ? 'Fictional map-only proprietor preview'
          : 'Fictional applicant preview',
      name: party.registered_name,
      address: party.service_address,
      occupation: party.occupation,
      phone: party.phone,
      email: party.email,
      tin: party.tax_id_number,
      synthetic: true,
    };
  });

  protected readonly imageryStyle: StyleSpecification = {
    version: 8,
    sources: {
      'esri-world-imagery': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution:
          'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
      },
    },
    layers: [{ id: 'esri-world-imagery-layer', type: 'raster', source: 'esri-world-imagery' }],
  };
  protected readonly overviewFilter: FilterSpecification = [
    '==',
    ['get', 'layer'],
    'tenure_overview',
  ];
  protected readonly parcelFilter: FilterSpecification = ['==', ['get', 'layer'], 'parcel'];
  protected readonly foreshoreFilter: FilterSpecification = [
    '==',
    ['get', 'layer'],
    'foreshore_lease',
  ];
  protected readonly itaukeiFilter: FilterSpecification = [
    '==',
    ['get', 'layer'],
    'itaukei_lease_to_state',
  ];

  constructor() {
    const value = this.route.snapshot.data['page'];
    const validPage = Object.hasOwn(PAGE_TITLES, value) ? (value as PageKind) : 'dashboard';
    this.page = validPage;
    this.pageTitle = PAGE_TITLES[validPage];
    if (this.page === 'map') {
      const params = toSignal(this.route.queryParamMap, { requireSync: true });
      effect(() => {
        const ref = params().get('parcel');
        if (ref && this.spatial.featureCollection()) {
          this.focusLot(ref);
        }
      });
    }
  }

  ngOnInit(): void {
    this.session.switchMode(this.page === 'public' ? 'public' : 'internal');
    if (this.page === 'map') {
      void this.spatial.load().catch((error: unknown) => this.setError(error));
    }
  }

  private focusLot(ref: string): void {
    const feature = this.spatial
      .featureCollection()
      ?.features.find(
        ({ properties }) =>
          properties?.['layer'] === 'parcel' &&
          `parcel:${properties['hub']}:${properties['oid']}` === ref,
      );
    const geometry = feature?.geometry;
    const bounds = new LngLatBounds();
    if (geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon') {
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
      for (const polygon of polygons) {
        for (const [lng, lat] of polygon[0] ?? []) {
          bounds.extend([lng, lat]);
        }
      }
    }
    if (!feature || bounds.isEmpty()) {
      this.selectedMapFeature.set(null);
      this.message.set('The requested lot could not be located on the map.');
      return;
    }
    this.message.set('');
    this.setMapProperties(feature.properties);
    this.mapCenter.set(undefined);
    this.mapZoom.set(undefined);
    this.lotBounds.set(bounds);
  }

  protected setHub(hubId: string): void {
    const hub = HUBS.find((item) => item.id === hubId);
    if (hub) {
      this.lotBounds.set(undefined);
      this.mapCenter.set(hub.center);
      this.mapZoom.set(hub.zoom);
    }
  }

  protected selectMapFeature(event: MapLayerMouseEvent): void {
    const feature = event.features?.[0];
    if (feature) {
      this.setMapProperties(feature.properties);
      this.mapCenter.set([event.lngLat.lng, event.lngLat.lat]);
    }
  }

  protected visibleParcelLayout(): { visibility: 'visible' | 'none' } {
    return { visibility: this.layers.parcels().value() ? 'visible' : 'none' };
  }

  protected overviewLayout(): { visibility: 'visible' | 'none' } {
    return { visibility: this.layers.overview().value() ? 'visible' : 'none' };
  }

  protected foreshoreLayout(): { visibility: 'visible' | 'none' } {
    return { visibility: this.layers.foreshore().value() ? 'visible' : 'none' };
  }

  protected itaukeiLayout(): { visibility: 'visible' | 'none' } {
    return { visibility: this.layers.itaukeiLeases().value() ? 'visible' : 'none' };
  }

  protected submitPublicLookup(): void {
    const reference = this.publicTrackingReference().value().trim().toUpperCase();
    this.publicStatusResult.set(reference ? this.redaction.publicStatus(reference) : null);
    if (!reference || !this.publicStatusResult()) {
      this.message.set('No public status record matches that tracking reference.');
    } else {
      this.message.set('');
    }
  }

  protected submitPublicTitleSearch(): void {
    const term = this.publicTitleQuery().value().trim().toLowerCase();
    if (!term) {
      this.publicTitleResult.set(null);
      this.message.set('Enter a title number, lot, plan, or registered name to search.');
      return;
    }
    const match = this.currentTitles().find((title) => {
      const parcel = this.store.parcels().find((item) => item.title_id === title.title_id);
      const owner = this.store
        .registeredProprietors()
        .find((item) => item.title_id === title.title_id && item.valid_to === null);
      return [
        title.title_number,
        title.land_description,
        parcel?.lot_number,
        parcel?.dp_number,
        owner?.name_as_registered,
      ]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLowerCase().includes(term));
    });
    this.publicTitleResult.set(
      match ? this.redaction.publicTitle(match.title_id, this.asAtIso()) : null,
    );
    this.audit.record('SEARCH', 'Title', match?.title_id ?? 'no-match');
    if (!match) {
      this.message.set('No title matched the public search. Search results are illustrative only.');
    } else {
      this.message.set('');
    }
  }

  protected createLodgement(): void {
    if (this.session.role() !== 'CSO') {
      this.message.set('Only a Customer Service Officer can capture a counter lodgement.');
      return;
    }
    const title = this.store
      .titles()
      .find((item) => item.title_id === this.lodgement.titleId().value());
    const lodger = this.store.parties()[0];
    const transferee = this.store.parties()[1];
    if (!title || !lodger || !transferee) {
      this.message.set('The selected title or synthetic party records are unavailable.');
      return;
    }
    const sequence = this.store.dealings().length + 101;
    const suffix = String(sequence).padStart(6, '0');
    const dealingId = `DEAL-DEMO-NEW-${suffix}`;
    const trackingReference = `LDG-2026-${suffix}`;
    const quote = this.fees.quote(this.draftDealing());
    const dealing: Dealing = {
      ...this.draftDealing(),
      dealing_id: dealingId,
      dealing_no: `DLG-2026-${suffix}`,
      lodgement_id: `LDG-DEMO-${suffix}`,
      lodgement_datetime: this.clock.nowIso(),
      lodgement_slip_no: `SLP-DEMO-${suffix}`,
      tracking_reference: trackingReference,
      fee_calculated_cents: quote.total_cents,
      assigned_officer_id: this.session.activeUser().user_id,
      document_ids: [`DOC-${suffix}-TRANSFER`, `DOC-${suffix}-DUP-CT`, `DOC-${suffix}-CGT`],
    };
    const documents: Document[] = [
      this.createDocument(dealingId, dealing.document_ids[0], 'Transfer', 'Original'),
      this.createDocument(dealingId, dealing.document_ids[1], 'Duplicate CT', 'Duplicate'),
      this.createDocument(dealingId, dealing.document_ids[2], 'CGT certificate', 'Original'),
    ];
    this.store.dealings.update((items) => [...items, dealing]);
    this.store.documents.update((items) => [...items, ...documents]);
    this.store.consents.update((items) => [
      ...items,
      {
        consent_id: `CON-${suffix}-FRCS`,
        dealing_id: dealingId,
        authority: 'FRCS',
        consent_reference: `DEMO-CGT-${suffix}`,
        cgt_clearance_cert_no: `DEMO-CGT-${suffix}`,
        cgt_clearance_date: DEMO_CGT_DATE,
        outcome: 'Granted',
        blocks_registration: true,
      },
    ]);
    this.audit.record('CREATE', 'Dealing', dealingId, {
      field: 'tracking_reference',
      new_value: trackingReference,
    });
    try {
      this.workflow.transition(dealingId, 'Under examination', 'Counter lodgement received.');
      void this.router.navigate(['/workflow', dealingId]);
    } catch (error) {
      this.setError(error);
    }
  }

  protected updateConsent(consentId: string, outcome: ConsentOutcome): void {
    if (!['DEPUTY_REGISTRAR', 'REGISTRAR'].includes(this.session.role())) {
      this.message.set('Only a Deputy Registrar or Registrar can update consent showcase records.');
      return;
    }
    const consent = this.store.consents().find((item) => item.consent_id === consentId);
    if (!consent) {
      this.message.set('Consent record was not found.');
      return;
    }
    this.store.consents.update((items) =>
      items.map((item) => (item.consent_id === consentId ? { ...item, outcome } : item)),
    );
    this.audit.record('TRANSITION', 'Consent', consentId, {
      field: 'outcome',
      old_value: consent.outcome,
      new_value: outcome,
    });
    this.message.set(`Consent recorded as ${outcome}. Rules have been re-evaluated.`);
  }

  protected transition(nextStatus: DealingStatus): void {
    const dealing = this.activeDealing();
    if (!dealing) {
      return;
    }
    this.perform(() =>
      this.workflow.transition(dealing.dealing_id, nextStatus, this.transitionRemark(nextStatus)),
    );
  }

  protected approve(): void {
    const dealing = this.activeDealing();
    if (!dealing) {
      return;
    }
    this.perform(() => this.workflow.approveDealing(dealing.dealing_id));
  }

  protected register(): void {
    const dealing = this.activeDealing();
    if (!dealing) {
      return;
    }
    this.perform(() => {
      const registered = this.workflow.registerDealing(dealing.dealing_id);
      this.message.set(
        `${registered.dealing_no} registered. Memorial ${registered.memorial_no} generated.`,
      );
    });
  }

  protected issueReceipt(): void {
    const dealing = this.activeDealing();
    if (!dealing) {
      return;
    }
    this.perform(() => {
      const receipt = this.fees.issueReceipt(dealing.dealing_id, 'Cash');
      this.message.set(`Illustrative receipt ${receipt} issued.`);
    });
  }

  protected reverseReceipt(): void {
    const dealing = this.activeDealing();
    const receiptNo = dealing?.receipt_no;
    if (!dealing || !receiptNo) {
      this.message.set('This dealing has no receipt to reverse.');
      return;
    }
    this.perform(() => {
      this.fees.reverseReceipt(receiptNo, this.reversalReason().value());
      this.message.set(`Receipt ${receiptNo} reversed. Original receipt retained.`);
    });
  }

  protected signSearch(search: Search): void {
    const role = this.session.role();
    const user = this.session.activeUser();
    const field =
      role === 'CSO'
        ? 'cso_assigned'
        : role === 'SEARCH_OFFICER'
          ? search.handoff_signatures.search_received_from_doc_ctrl
            ? 'search_handed_to_cashier'
            : 'search_received_from_doc_ctrl'
          : role === 'DOC_CONTROL'
            ? 'doc_ctrl_received_from_search'
            : null;
    if (!field) {
      this.message.set('Only CSO, Search Officer, or Document Control can sign this hand-off.');
      return;
    }
    if (
      (field === 'search_received_from_doc_ctrl' && !search.handoff_signatures.cso_assigned) ||
      (field === 'search_handed_to_cashier' &&
        !search.handoff_signatures.search_received_from_doc_ctrl) ||
      (field === 'doc_ctrl_received_from_search' &&
        !search.handoff_signatures.search_handed_to_cashier)
    ) {
      this.message.set('Complete the preceding SOP-004 hand-off signature first.');
      return;
    }
    if (search.handoff_signatures[field]) {
      this.message.set('This hand-off signature is already recorded.');
      return;
    }
    const signature = {
      officer_id: user.user_id,
      officer_name: user.name,
      role,
      timestamp: this.clock.nowIso(),
    };
    this.store.searches.update((items) =>
      items.map((item) =>
        item.search_id === search.search_id
          ? { ...item, handoff_signatures: { ...item.handoff_signatures, [field]: signature } }
          : item,
      ),
    );
    this.audit.record('SEARCH', 'Search', search.search_id, {
      field,
      new_value: user.name,
    });
    this.message.set(`${user.name} signed the ${field.replaceAll('_', ' ')} hand-off.`);
  }

  protected printPreview(): void {
    window.print();
  }

  protected formatMoney(cents: number): string {
    return formatFjd(cents);
  }

  protected formatRole(role: Parameters<typeof formatRoleLabel>[0]): string {
    return formatRoleLabel(role);
  }

  protected titleCaseSearchType(searchType: Search['search_type']): string {
    return formatTitleText(searchType);
  }

  protected titleCaseDealingType(dealingType: DealingType): string {
    return formatTitleText(dealingType);
  }

  protected formatTimestamp(timestamp: string): string {
    return formatFijiTimestamp(timestamp);
  }

  protected activeSearches(): Search[] {
    return this.store.searches();
  }

  protected consentsForActiveDealing() {
    const dealing = this.activeDealing();
    return dealing
      ? this.store.consents().filter((item) => item.dealing_id === dealing.dealing_id)
      : [];
  }

  protected documentsForActiveDealing(): Document[] {
    const dealing = this.activeDealing();
    return dealing
      ? this.store.documents().filter((item) => dealing.document_ids.includes(item.document_id))
      : [];
  }

  protected isHistorical(): boolean {
    return Date.parse(this.asAtIso()) < Date.parse(DEMO_NOW_ISO);
  }

  protected asAtIso(): string {
    // The picker supplies wall-clock fields in the browser's zone, but the folio uses Fiji time.
    const local = formatDate(this.asAtInput().value(), "yyyy-MM-dd'T'HH:mm", 'en-US');
    return new Date(`${local}:00+12:00`).toISOString();
  }

  protected titleAsAtLabel(): string {
    return formatFijiTimestamp(this.asAtIso());
  }

  protected readonly auditRows = computed(() => [...this.store.auditLog()].reverse());

  protected mapCountLabel(): string {
    return `${this.spatial.featureCount().toLocaleString()} features loaded`;
  }

  protected partyName(partyId: string): string {
    return (
      this.store.parties().find((party) => party.party_id === partyId)?.registered_name ??
      `Unlinked party (${partyId})`
    );
  }

  protected mapFeatureFilter(): FilterSpecification {
    const feature = this.selectedMapFeature();
    if (!feature) {
      return ['==', ['get', 'oid'], -1];
    }
    return [
      'all',
      ['==', ['get', 'oid'], feature.oid],
      ['==', ['get', 'layer'], feature.layer],
      ['==', ['get', 'hub'], feature.hub],
    ];
  }

  protected mapSearchFeature(): void {
    const term = this.mapSearch().value().trim().toLowerCase();
    if (!term) {
      return;
    }
    const feature = this.spatial.featureCollection()?.features.find((item) => {
      const props = item.properties as Record<string, unknown> | null;
      return (
        props !== null &&
        [props['titleRef'], props['lot'], props['plan'], props['landName'], props['oid']]
          .filter((value) => value !== undefined && value !== null)
          .some((value) => String(value).toLowerCase().includes(term))
      );
    });
    if (!feature) {
      this.message.set('No spatial feature matched that search.');
      return;
    }
    this.setMapProperties(feature.properties);
    this.message.set('');
  }

  private setMapProperties(value: unknown): void {
    if (typeof value !== 'object' || value === null) {
      return;
    }
    const properties = value as Record<string, unknown>;
    const layer = (
      ['parcel', 'foreshore_lease', 'itaukei_lease_to_state', 'tenure_overview'] as const
    ).find((candidate) => candidate === properties['layer']);
    const hub = (['suva', 'nadi', 'labasa', 'national'] as const).find(
      (candidate) => candidate === properties['hub'],
    );
    const tenure = TENURE_TYPES.find((candidate) => candidate === properties['tenure']);
    if (
      typeof properties['oid'] !== 'number' ||
      !Number.isSafeInteger(properties['oid']) ||
      !layer ||
      !hub ||
      !tenure
    ) {
      return;
    }
    this.selectedMapFeature.set({
      oid: properties['oid'],
      layer,
      hub,
      tenure,
      ...(typeof properties['lot'] === 'string' ? { lot: properties['lot'] } : {}),
      ...(typeof properties['plan'] === 'string' ? { plan: properties['plan'] } : {}),
      ...(typeof properties['titleRef'] === 'string' ? { titleRef: properties['titleRef'] } : {}),
      ...(typeof properties['landName'] === 'string' ? { landName: properties['landName'] } : {}),
      ...(typeof properties['landType'] === 'string' ? { landType: properties['landType'] } : {}),
      ...(typeof properties['areaHa'] === 'number' ? { areaHa: properties['areaHa'] } : {}),
      ...(typeof properties['areaM2'] === 'number' ? { areaM2: properties['areaM2'] } : {}),
      ...(typeof properties['purpose'] === 'string' ? { purpose: properties['purpose'] } : {}),
      ...(typeof properties['province'] === 'string' ? { province: properties['province'] } : {}),
      ...(typeof properties['island'] === 'string' ? { island: properties['island'] } : {}),
      ...(typeof properties['dtcpRef'] === 'string' ? { dtcpRef: properties['dtcpRef'] } : {}),
      ...(typeof properties['verified'] === 'boolean' ? { verified: properties['verified'] } : {}),
      ...(typeof properties['fileHeader'] === 'string'
        ? { fileHeader: properties['fileHeader'] }
        : {}),
      ...(typeof properties['description'] === 'string'
        ? { description: properties['description'] }
        : {}),
      ...(typeof properties['status'] === 'string' ? { status: properties['status'] } : {}),
      ...(typeof properties['leaseNo'] === 'string' ? { leaseNo: properties['leaseNo'] } : {}),
      ...(typeof properties['dateIssued'] === 'string'
        ? { dateIssued: properties['dateIssued'] }
        : {}),
      ...(typeof properties['fileStatus'] === 'string'
        ? { fileStatus: properties['fileStatus'] }
        : {}),
      ...(typeof properties['ref'] === 'string' ? { ref: properties['ref'] } : {}),
      ...(properties['syntheticApplicant'] === true ? { syntheticApplicant: true } : {}),
      ...(properties['synthetic'] === true ? { synthetic: true } : {}),
    });
  }

  private createDocument(
    dealingId: string,
    documentId: string,
    docType: Document['doc_type'],
    docRole: Document['doc_role'],
  ): Document {
    return {
      document_id: documentId,
      linked_entity_type: 'Dealing',
      linked_entity_id: dealingId,
      doc_type: docType,
      doc_role: docRole,
      filename: `sample-${docType.toLowerCase().replaceAll(' ', '-')}.pdf`,
      file_ref: `demo/${documentId.toLowerCase()}.pdf`,
      file_hash: 'e'.repeat(64),
      retention_class: 'Permanent registry record',
      access_classification: docType === 'Duplicate CT' ? 'Restricted' : 'Internal',
      chain_of_custody: [],
    };
  }

  private transitionRemark(nextStatus: DealingStatus): string {
    return nextStatus === 'Queries raised'
      ? 'Synthetic query raised for showcase.'
      : `Status updated to ${nextStatus}.`;
  }

  private perform(action: () => void): void {
    try {
      action();
    } catch (error) {
      this.setError(error);
    }
  }

  private setError(error: unknown): void {
    this.message.set(error instanceof Error ? error.message : 'The requested action failed.');
  }
}

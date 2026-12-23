# TDIS Phase 1 Prototype — `AGENTS.md` (Engineering Rules, Architecture, Domain Logic & Todo)

> **PROTOTYPE / TENDER SHOWCASE — NO DATA PERSISTED.**
> This Angular application in `tdis/` is an interactive **workflow showcase** for the Republic of Fiji Ministry of Justice (MoJ) **Titles & Deeds Information System (TDIS) Phase 1** (ITC Contract 14/2026). All state lives in memory via Angular Signals and resets on page reload. **No backend, no API writes, no `localStorage`/`sessionStorage`/`IndexedDB` record persistence, and zero real personal information.**

This file preserves the Angular v22 engineering rules originally generated in `tdis/AGENTS.md` and adds the complete implementation plan, Torrens domain logic, spatial data preprocessing spec, UI/theme spec, GitHub Pages deployment plan, and ordered todo checklist.

---

## 1. Engineering Conventions (Preserved Angular v22 Rules + Verified Stack Notes)

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

### TypeScript Best Practices

- Use strict type checking (keep `strictNullChecks` enabled — do **not** disable it as suggested in generic READMEs unless forced by an unpatchable third-party type error).
- Respect existing [tsconfig.json](tsconfig.json) flags: `noImplicitOverride: true`, `noPropertyAccessFromIndexSignature: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`, `isolatedModules: true`.
- Prefer type inference when the type is obvious.
- Avoid the `any` type; use `unknown` when type is uncertain.

### Angular Best Practices

- Always use standalone components over NgModules.
- Must **NOT** set `standalone: true` inside Angular decorators — it is the default in Angular v20+.
- Do **NOT** set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly — `OnPush` is the default in Angular v22+.
- Use signals for state management.
- Implement lazy loading for feature routes.
- Do **NOT** use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead.
- Use `NgOptimizedImage` for all static images (`NgOptimizedImage` does not work for inline base64 images).

### Accessibility Requirements

- It **MUST** pass all AXE checks.
- It **MUST** follow all WCAG AA minimums, including focus management (especially in drawers/modals), color contrast (`>= 4.5:1` for text, `>= 3:1` for large text/UI controls), keyboard operability, and ARIA attributes (`aria-label` on map/icon-only controls).
- Never convey status, tenure, or blocked rules gates by color alone — always pair color with text label and/or icon.

### Components

- Keep components small and focused on a single responsibility.
- Use `input()` and `output()` functions instead of decorators.
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`.
- Use `computed()` for derived state.
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized.
- Prefer inline templates for small components.
- Prefer Signal Forms (`@angular/forms/signals`, verified present in `@angular/forms@22.3.4`) for new forms. They provide signal-based state, type-safe field access, and schema-based validation.
- When not using Signal Forms, prefer Reactive Forms instead of Template-driven ones.
- Do **NOT** use `ngClass`; use `class` bindings instead.
- Do **NOT** use `ngStyle`; use `style` bindings instead.
- Do **NOT** import `CommonModule`; import only the directives and pipes the template uses (such as `AsyncPipe`, `DatePipe`, `DecimalPipe`, `CurrencyPipe`).
- When using external templates/styles, use paths relative to the component TS file.

### State Management

- Use signals for local and store state.
- Use `computed()` for derived state.
- Keep state transformations pure and predictable.
- Do **NOT** use `mutate` on signals; use `update` or `set` instead.

### Templates

- Keep templates simple and avoid complex logic.
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`.
- Use the async pipe to handle observables.
- Do not assume globals like `new Date()` are available directly in templates (inject a `ClockService` or derive formatted timestamps in TS).

### Services

- Design services around a single responsibility.
- Prefer the `@Service` decorator (verified exported from `@angular/core@22.3.4`) over `@Injectable({providedIn: 'root'})` for new singleton services.
- Use the `inject()` function instead of constructor injection.

### Verified Package Versions & Stack Constraints (`tdis/package.json`)

- `@angular/*`: `^22.3.0` (resolved `22.3.4`; `@angular/animations` is **not** installed — do not import `provideAnimations()`).
- `ng-zorro-antd`: `^22.2.1` (exports `./i18n`, `./icon`, `./core/config`, `./ng-zorro-antd.variable.min.css`, etc.; `./style/default.less` is **not** exported).
- `@ant-design/icons-angular`: `22.1.1` (exports `./icons` — register only icons actually used via `provideNzIcons([...])` to keep bundle size down).
- `@maplibre/ngx-maplibre-gl`: `^22.3.4` (exports `.` and `./config` with `provideMaplibreWorker`).
- `maplibre-gl`: `^6.23.0` — **ESM-only v6 requires explicit worker assets or tiles will 404 and nothing renders!**
  - Copy both `maplibre-gl-worker.mjs` and `maplibre-gl-shared.mjs` from `node_modules/maplibre-gl/dist` to output `/` in `angular.json`.
  - Provide `provideMaplibreWorker('maplibre-gl-worker.mjs')` in `src/app/app.config.ts`. It resolves against `document.baseURI`, so GitHub Pages `--base-href` works cleanly.
  - Load `node_modules/maplibre-gl/dist/maplibre-gl.css`.
- `angular-cli-ghpages`: `^3.1.2` (already installed; `deploy` target already present in `angular.json`).
- Test runner: Vitest (`^5.0.0`) via `@angular/build:unit-test` (`npm test`).

---

## 2. Project Context, Source Materials & Hard Guardrails

### Authoritative Workspace Sources (relative to `tdis/`)

| Source | Purpose |
|---|---|
| `../markdown/SECTION 2 - Scope Of Work.md` | RFP Phase 1 Stage 1A & Stage 1B scope, ITC Fiji hosting residency, evaluation criteria, milestones |
| `../markdown/SECTION 1 - Terms and Conditions of Supply.md` | Tender metadata (ITC Contract 14/2026, Suva closing context, English language) |
| `../markdown/SECTION 3 - Bid Submission Sheet.md` | Tender reference (`ITC Contract 14/2026`) |
| `../markdown/SECTION 4 - Check List.md` | Proposal compliance checklist context |
| `../markdown/SOP004-BUSINESS-TITLE-SEARCH-FORMS-V1.0.md` | Business Search Form fields (up to 10 items) + 4 official-use hand-off signatures |
| `../markdown/SOP004-PUBLIC-TITLE-SEARCH-FORM-V1.0.md` | Public Search Form fields (up to 4 items + District + Owner/Plan/Lot) + 4 official-use hand-off signatures |
| `../markdown/LandTransferAct-141.md` | Full text of Laws of Fiji, Chapter 131 Land Transfer Act & Regulations (reference only) |
| `../schema/Torrens_TDIS_Research_and_Fields.md` | Torrens principles, 3-record discipline, Fiji wrinkles, rules-engine inputs, open questions |
| `../schema/Torrens_TDIS_Requirements.csv` | 44 structured requirements (`R-01` to `R-44`) |
| `../schema/Torrens_TDIS_DataDictionary.csv` | 160 field rows across 18 entities |
| `../NOTES.txt` | Operational clarifications from MoJ (see below) |
| `../spatial/*.geojson` | 8 raw ArcGIS-exported GeoJSON layers (~427 MB total — **never commit/bundle raw files!**) |

### Key Operational Facts (`../NOTES.txt`)

- **Legacy TDRS**: Runs on SQL Server 2000 on Windows Server 2003. Tracks **lodgements only** (registration metadata, not document images).
- **Legacy MS-DOS system**: Holds pre-2005 records (~1995–2005), still used for historical searches.
- **Digitisation baseline**: **~95% of physical documents are already scanned to PDF** on the Digitisation Server, indexed by **CT, Lease, or Deed number only**. Digitisation is scoped as a **scan-index-QA pipeline with OCR and human review**, initially triggered on a search-request basis.
- **Scanner hardware**: Recommendation only; vendor is **not** expected to procure or cost scanners.
- **Related public pages**: `justice.gov.fj/titles/` and `justice.gov.fj/deeds/`.

### Hard Guardrails & Cautions

1. **No persistence**: Never write to a server, database, `localStorage`, `sessionStorage`, or `IndexedDB`. Optionally provide a **"Reset Demo Data"** button that restores initial signal state in memory.
2. **Banner visibility**: Display a persistent, accessible, non-intrusive top ribbon across both Internal and Public modes:
   > `PROTOTYPE / TENDER SHOWCASE — Dummy personal data. No changes are saved or persisted.`
3. **100% dummy person information**: Strip all real officer, creator, editor, surveyor, verifying officer, and applicant names from extracted GeoJSON. Use only synthetic/fictional names, law firms, banks, addresses, phone numbers (`+679 700 00xx`), emails (`*.example`), and TINs (`99-XXXXX-X`). Keep real cadastral geometries and `Lot`/`DP`/`CT`/`Lease` numbering format (except `itaukei_lease_to_state_6` which has no source domain attributes — see Section 6).
4. **Terminology caution**: Never reference the unrelated open standard `torrens.land` anywhere in code, docs, or UI copy.
5. **Indicative statutory citations**: Section citations inherited from `../schema/Torrens_TDIS_Research_and_Fields.md` and `Torrens_TDIS_Requirements.csv` (Land Transfer Act [Cap 131]) are **indicative working mappings**. Label them as `"LTA (indicative)"` in tooltips/docs and include a note that MoJ / Fiji legal counsel must confirm each citation before BRD/contract reliance.
6. **Non-Torrens registers stay distinct**: Deeds (Registration Act 1879), Charitable Trusts (1945 Act), and Religious Bodies (1881 Act) are **not** Torrens title registers — show them in their own `/registers` tabs while keeping them searchable from the office portal.
7. **Illustrative fees**: Seeded FJD fee rates are illustrative prototype values unless official MoJ Gazette fee schedules are supplied. Clearly mark them `"Illustrative Fee Schedule (FJD)"`.

---

## 3. Target Scope, Dual Modes & User Roles

### Chosen Prototype Scope

**Stage 1A core + selected Stage 1B showcase**:

- **Stage 1A Core**: Counter digital lodgement capture + tracking reference, officer assignment & workflow queue, status transitions + simulated SMS/email notifications, self-serve public status lookup, SOP-004 Public & Business Search, Registrar dashboard, immutable audit log viewer.
- **Stage 1B Showcase**: GIS Title & Tenure Explorer (`ngx-maplibre-gl` + ESRI World Imagery XYZ), Title Register Folio with append-only history & **As-At Date** snapshot, 9-gate registration rules engine & consent chain simulation, configurable fee calculation + receipt/reversal preview, printable Memorial / Duplicate CT Note / Certified True Copy previews, plus light read-only previews of **Secondary Statutory Registers** (Deeds, Charitable Trusts, Religious Bodies, Deposited Plans) and **Digitisation / Legacy Migration** pipeline (reflecting the ~95% pre-scanned PDF baseline).

### Dual Application Modes

| Mode | Entry Route | Purpose | Data Access Rule |
|---|---|---|---|
| **Internal Registry Workspace** | `/dashboard` (default) | Registry staff operations with live **Role Switcher** in top bar | Role-scoped actions + full internal records (still dummy people) |
| **Public Portal** | `/public` | Self-serve tracking lookup + SOP-004 Public/Business search submission & preview | **Redacted DTOs only** — redaction enforced inside `SearchService` / `PublicPortalService`, never merely hidden via CSS |

### Six Registry Roles (from `User` entity in Data Dictionary)

| Role ID | Display Title | Primary Queues & Allowed Actions |
|---|---|---|
| `CSO` | Customer Service Officer | Capture new counter lodgements, issue tracking ref, assign SOP-004 search (Sig #1), intake queries |
| `SEARCH_OFFICER` | Search Officer | Execute searches, prepare results & CTC draft, sign search hand-offs (Sig #2 receive from Doc Control, Sig #3 hand to Cashier) |
| `DOC_CONTROL` | Document Control Officer | Manage physical/scanned evidence & chain of custody, digitisation QA review, sign Doc Control hand-off (Sig #4), duplicate CT custody check |
| `CASHIER` | Cashier | Review fee calculation, issue numbered receipt, record mock payment method (Cash/Cheque/EFT/Card/Mobile money), preview receipt reversal |
| `DEPUTY_REGISTRAR` | Deputy Registrar | Examine dealing against 9-gate rules engine, raise/resolve queries, approve & register dealings (when all 9 gates pass), emit Memorial & Duplicate CT Note |
| `REGISTRAR` | Registrar of Titles | All Deputy Registrar powers + Registrar Dashboard oversight, Rectification preview (error/omission/mis-survey), exception overrides for *non-statutory* workflow routing only (never bypass statutory gates), full Audit Log inspection |

> Switching roles updates available action buttons, queue filters, and logs a `ROLE_SWITCH` informational event in the session audit log. **Never auto-approve** any dealing regardless of role (R-10).

---

## 4. Architecture & Planned Folder Structure

```text
tdis/
├── angular.json                        # Styles, MapLibre worker assets, budgets, deploy target
├── scripts/
│   └── prepare-spatial-data.py         # Reproducible preprocessor reading ../spatial/*.geojson -> public/tdis-spatial.geojson
├── public/
│   ├── favicon.ico
│   └── tdis-spatial.geojson            # GENERATED (14.13 MB raw / 1.75 MB gzipped, 36,618 features, zero PII)
└── src/
    ├── index.html                      # Title: "TDIS Phase 1 Prototype — Fiji Ministry of Justice"
    ├── styles.css                      # Theme CSS variables, ng-zorro overrides, MapLibre layout fixes, @media print
    ├── main.ts
    └── app/
        ├── app.ts                      # Thin shell wrapper (<router-outlet /> + layout)
        ├── app.config.ts               # provideRouter(withHashLocation()), provideNzI18n, provideNzIcons, provideMaplibreWorker
        ├── app.routes.ts               # Lazy-loaded feature routes
        ├── core/
        │   ├── models/
        │   │   ├── enums.ts            # Canonical enums (Tenure, DealingType, InterestType, DealingStatus, Authority, DocRole, Role, etc.)
        │   │   ├── entities.ts         # All 18 Torrens/TDIS entity interfaces + spatial feature property interfaces
        │   │   ├── rules.ts            # RuleGateResult, RulesEvaluation, FeeLine, FeeQuote, RedactedTitleView
        │   │   └── index.ts
        │   ├── services/
        │   │   ├── clock.service.ts            # Deterministic timestamp provider + Fiji time formatting (UTC+12)
        │   │   ├── session.service.ts          # Active mode (internal/public), active Role, dummy current User
        │   │   ├── registry-store.service.ts   # In-memory signals for all 18 entities, mutations (pure set/update), resetDemo()
        │   │   ├── rules-engine.service.ts     # Pure 9-gate evaluation per dealing type
        │   │   ├── fee-calculator.service.ts   # Configurable FJD schedule (flat, per-lot, per-plan, consideration-banded, tax, reversal)
        │   │   ├── workflow.service.ts         # Allowed transitions, status events, simulated SMS/email notifications, SLA calc
        │   │   ├── audit.service.ts            # Append-only in-memory AuditLog for reads & writes
        │   │   ├── redaction.service.ts        # Public-portal DTO projection & redaction rules (R-44)
        │   │   ├── title-snapshot.service.ts   # "As-at date" append-only register reconstruction
        │   │   └── spatial-data.service.ts     # Fetches `tdis-spatial.geojson` once via document.baseURI, caches FeatureCollection + metadata in signals
        │   └── layout/
        │       ├── app-shell.ts                # Prototype banner, mode switch, role switcher, sidebar nav (internal), civic header
        │       └── public-shell.ts             # Clean public-facing header/footer for /public
        ├── data/
        │   ├── seed-parties.ts         # 100% dummy natural persons, companies, firms, banks, agencies, officers
        │   ├── seed-fee-schedule.ts    # Illustrative effective-dated FJD fee schedule + consideration bands
        │   ├── seed-registry.ts        # Seeded Titles, Parcels (linked to real Suva/Nadi/Labasa refs), DPs, Proprietors, Interests, Caveats
        │   ├── seed-dealings.ts        # Pre-staged workflow showcase dealings, Consents, Documents, StatusEvents, Notifications, Fees
        │   ├── seed-searches.ts        # SOP-004 Public & Business searches + hand-off signature records
        │   ├── seed-secondary.ts       # Deeds (1879), Charitable Trusts (1945), Religious Bodies (1881), Digitisation/Migration records
        │   └── seed-audit.ts           # Initial historical AuditLog entries
        ├── shared/
        │   ├── components/
        │   │   ├── status-badge.ts             # Color + icon + text WCAG-compliant badge
        │   │   ├── tenure-tag.ts               # Canonical tenure badge + legend swatch
        │   │   ├── prototype-banner.ts         # Accessible persistent no-persistence disclaimer
        │   │   ├── mini-map.ts                 # Compact parcel preview map reusing ngx-maplibre-gl + ESRI basemap
        │   │   ├── print-preview-modal.ts      # Memorial / Duplicate CT Note / Certified True Copy / Receipt printable view
        │   │   └── rules-gate-panel.ts         # Reusable 9-gate evaluation checklist with blockers & anchors
        │   └── utils/
        │       ├── tenure-normalizer.ts        # Dirty GeoJSON tenure strings -> canonical TenureType
        │       ├── formatters.ts               # FJD money, Fiji timestamp, TIN mask, share fraction formatters
        │       └── validators.ts               # Mock TIN format, local address check, execution clause check
        └── features/
            ├── public-portal/          # /public (self-serve status lookup + redacted SOP-004 search)
            ├── dashboard/              # /dashboard (Registrar KPIs, backlog, turnaround, caveats, revenue, digitisation)
            ├── map-explorer/           # /map (full-viewport ngx-maplibre-gl + ESRI satellite + layer panel + inspector drawer)
            ├── titles/                 # /titles & /titles/:titleNumber (folio, priority list, as-at slider, evidence vs register, CTC)
            ├── lodgements/             # /lodgements/new (Signal Forms counter lodgement wizard + live rules/fees)
            ├── workflow/               # /workflow & /workflow/:dealingId (role queue, examination, consents, cashier, register/memorial)
            ├── searches/               # /searches (internal SOP-004 Business/Public workbench + 4-step hand-off signatures)
            ├── registers/              # /registers (Deeds 1879, Charitable Trusts 1945, Religious Bodies 1881, Deposited Plans)
            ├── digitisation/           # /digitisation (scan-index-QA queue, ~95% baseline, TDRS/MS-DOS migration summary)
            └── audit/                  # /audit (filterable immutable session audit trail)
```

---

## 5. Core Domain Logic (Torrens Title & TDIS Rules)

### 5.1 Fundamental Torrens Principles (Drive Every UI & State Decision)

1. **Title by registration, not registration of title**: An executed transfer/mortgage/lease is legally inert while in `Received`, `Under examination`, `Awaiting consent`, `Awaiting payment`, or `Queries raised`. State changes on `Title`, `RegisteredProprietor`, `Interest`, and `Caveat` happen **only** inside the `registerDealing()` transition executed by `DEPUTY_REGISTRAR` or `REGISTRAR`.
2. **Mirror Principle**: Every recognised interest, encumbrance, and caveat appears on the title folio. No implied/off-register trusts or interests (R-04).
3. **Curtain Principle**: The current register view stands on its own without forcing purchasers to inspect historical deeds; prior versions remain retrievable via **History** and **As-At Date**.
4. **Indemnity / Guarantee Principle**: Immutable audit log of every read and write + append-only register rows + retained evidence metadata allow assessment of compensation claims and rectification (`error | omission | mis-survey`).
5. **Three-Record Discipline** (explicitly surfaced as distinct tabs on `/titles/:titleNumber` and badges across the app):
   - **Register / Title** (`Record of Record — Conclusive`, versioned append-only rows)
   - **Instrument / Dealing** (`Evidence Only — Inert Until Registered`)
   - **Plan / Parcel** (`Surveyed Geometry & Lot Identity`)
   - UI must display a clear note: *"Scanned document images are evidence only — never the register."*

### 5.2 Complete 18-Entity Data Model (`../schema/Torrens_TDIS_DataDictionary.csv`)

Implement strict TypeScript interfaces for all 18 entities in `src/app/core/models/entities.ts`:

1. `Party`: `party_id`, `party_type`, `registered_name`, `former_names[]`, `tax_id_number`, `id_type`, `id_number`, `date_of_birth`, `occupation`, `nationality`, `service_address`, `postal_address`, `phone`, `email`, `roles[]`
2. `Parcel`: `parcel_id`, `title_id`, `lot_number`, `dp_number`, `parish_district`, `province_division`, `area_hectares`, `tenure_type`, `term_start`, `term_end`, `status`, `geometry_ref` (links to GeoJSON feature key/OBJECTID — avoids duplicating huge polygon arrays in memory store)
3. `DepositedPlan`: `dp_id`, `dp_number`, `plan_type`, `lodging_date`, `approved_by` (`Director of Lands | Director of Town and Country Planning`), `approval_date`, `approval_ref`, `registered_surveyor` (dummy), `surveyor_licence_no` (dummy), `lots_created[]`, `lots_amalgamated[]`, `calculations_worksheet_doc_id`, `easement_flag`, `plan_image_doc_ids[]`, `fee_per_lot_cents`, `fee_per_plan_cents`
4. `Title`: `title_id`, `title_number`, `ct_serial_volume_folio`, `estate_type`, `tenure_type`, `land_description`, `first_registration_date`, `current_status` (`Active | Cancelled | Superseded | Converted | Provisional`), `duplicate_ct_issued`, `duplicate_ct_issue_date`, `duplicate_ct_issued_to`, `ct_image_doc_ids[]`, `last_amended`, `encumbrance_summary`, plus versioned snapshot fields (`valid_from`, `valid_to`, `version_no`)
5. `RegisteredProprietor`: `rp_id`, `title_id`, `party_id`, `name_as_registered`, `address_for_service`, `ownership_type` (`Sole | Joint tenants | Tenants in common`), `share_fraction`, `capacity`, `acquisition_date`, `acquisition_dealing_id`, `consent_required`, `valid_from`, `valid_to`
6. `Interest`: `interest_id`, `title_id`, `interest_type` (14 enum values from schema), `benefited_title_ids[]`, `burdened_title_ids[]`, `holder_party_id`, `created_by_dealing_id`, `instrument_date`, `registration_datetime` (ISO UTC+12 to the second — drives priority!), `priority_no`, `terms` (typed lease terms / covenants), `amount_secured_cents`, `currency`, `discharge_dealing_id`, `discharge_date`, `status` (`Registered | Lapsed | Removed | Discharged | Expired`), `endorsement_text`, `valid_from`, `valid_to`
7. `Dealing`: `dealing_id`, `dealing_no`, `dealing_type` (~28 enum values from schema), `title_ids[]`, `lodgement_id`, `lodgement_datetime`, `lodgement_slip_no`, `tracking_reference`, `instrument_date`, `execution_date`, `execution_witness_qualified`, `lta_correctness_clause_signed`, `solicitor_witnessed`, `lodger_party_id`, `solicitor_firm`, `party_ids[]`, `consideration_amount_cents`, `duty_paid_ref`, `stamp_ref`, `status`, `assigned_officer_id`, `registration_datetime`, `memorial_no`, `endorsement_text`, `rejection_reason`, `query_note`, `fee_calculated_cents`, `receipt_no`, `document_ids[]`, `duplicate_ct_returned`, `land_sales_act_applies`, `easement_certificate_attached`, `gazette_ad_cuttings_days`, `rectification_type`
8. `Consent`: `consent_id`, `dealing_id`, `authority` (`iTLTB | Director of Lands | Housing Authority | Methodist Church Lease Committee | Minister for Lands | FRCS`), `consent_reference`, `consent_date`, `cgt_clearance_cert_no`, `cgt_clearance_date`, `outcome` (`Granted | Refused | Pending`), `blocks_registration`, `note`
9. `Caveat`: `caveat_id`, `caveat_no`, `title_id`, `caveator_party_id`, `caveatee_party_id`, `caveator_snapshot` (name, local address, occupation, TIN), `caveatee_snapshot`, `nature_of_claim`, `grounds`, `lodged_datetime`, `priority_no`, `lapse_date`, `removal_reason` (`Court order | Withdrawal | Removal | Lapse`), `court_order_ref`, `status` (`Registered | Lapsed | Removed | Withdrawn`), `valid_from`, `valid_to`
10. `Search`: `search_id`, `search_ref` (Business No / Public No), `search_type` (`Business search | Public search | Certified true copy | Register inspection`), `time_in`, `requested_by_name`, `firm_or_company`, `address`, `contact_number`, `email`, `district`, `items[]` (up to 10 for Business, up to 4 for Public: `query_text`, `remarks`), `search_scope`, `results_summary`, `search_officer_id`, `date_requested`, `date_completed`, `certified_copy_ref`, `cost_cents`, `payment_method`, `delivery_method`, `comments`, `handoff_signatures` (`cso_assigned`, `search_received_from_doc_ctrl`, `search_handed_to_cashier`, `doc_ctrl_received_from_search`)
11. `Deed`: `deed_id`, `deed_type` (9 enum values), `grantor_party_ids[]`, `grantee_party_ids[]`, `trust_details`, `execution_date`, `registration_date`, `registration_no`, `book_page`, `status`
12. `CharitableTrust`: `trust_id`, `trust_name`, `registration_no`, `trustees[]`, `objects`, `registered_date`, `status`
13. `ReligiousBody`: `body_id`, `body_name`, `registration_no`, `address`, `date_registered`, `status`
14. `FeeRecord`: `fee_id`, `dealing_id`, `search_id`, `fee_code`, `description`, `basis` (`flat | per_lot | per_plan | consideration_band`), `quantity`, `base_amount_cents`, `tax_rate_bps`, `tax_amount_cents`, `total_cents`, `currency` (`FJD`), `payment_method`, `receipt_no`, `cashier_id`, `receipt_date`, `reversal_reason`, `reversed_receipt_no`, `financial_year`, `period`
15. `Document`: `document_id`, `linked_entity_type`, `linked_entity_id`, `doc_type` (~17 enum values), `doc_role` (`Original | Duplicate | Certified true copy | Copy | Cutting`), `filename`, `page_count`, `scan_date`, `dpi`, `colour_mode`, `file_ref`, `file_hash` (simulated SHA-256 hex), `ocr_text_preview`, `ocr_confidence`, `retention_class`, `disposition_date`, `access_classification` (`Public | Internal | Restricted`), `chain_of_custody[]`
16. `StatusEvent`: `event_id`, `dealing_id`, `from_status`, `to_status`, `officer_id`, `timestamp`, `remark`, `tracking_reference`, `notification_channel` (`SMS | Email | None`), `notification_sent_at`, `delivery_status` (`Queued | Sent | Delivered | Failed`), `sla_due`, `breach_flag`
17. `MigrationRecord`: `migration_id`, `source_system` (`TDRS_SQL2000 | MSDOS_PRE2005 | DIGITISATION_SERVER`), `source_ref`, `title_no`, `dealing_no`, `deed_no`, `scan_batch_id`, `image_ref`, `index_confidence`, `verified_by`, `verification_date`, `exception_reason`, `reconciliation_status` (`Pending | Matched | Exception | Verified | Signed off`), `cutover_date`, `migrated_by`
18. `AuditLog` & `User`:
    - `AuditLog`: `audit_id`, `entity`, `entity_id`, `action` (`READ | CREATE | TRANSITION | REGISTER | RECEIPT | REVERSE | SEARCH | REDACT_VIEW | ROLE_SWITCH`), `field`, `old_value`, `new_value`, `officer_id`, `role`, `timestamp`, `ip_masked` (`10.20.x.x` dummy internal IP)
    - `User`: `user_id`, `name` (dummy), `role` (`CSO | SEARCH_OFFICER | DOC_CONTROL | CASHIER | DEPUTY_REGISTRAR | REGISTRAR`), `office` (`Suva HQ | Lautoka/Nadi District | Labasa District`), `permissions[]`, `active`

### Field Conventions

- **Money**: Store all amounts as **integer FJD cents** (`*_cents: number`) — never floating-point dollars. Format cleanly via helper (`FJD 1,250.00`).
- **Timestamps**: Store ISO-8601 strings with explicit `+12:00` Fiji offset or UTC converted consistently via `ClockService`; always keep `instrument_date` separate from `registration_datetime`.
- **Versioning**: Append-only arrays for `Title` revisions, `RegisteredProprietor`, `Interest`, and `Caveat` rows with `valid_from` / `valid_to` (`null` = currently effective). Never overwrite in place during `registerDealing()` or rectification!
- **Identity**: Surrogate UUID-like string IDs + unique natural keys (`title_number`, `dp_number`, `dealing_no`, `tracking_reference`, `caveat_no`, `receipt_no`).

### 5.3 Workflow State Machine (`WorkflowService`)

```text
Received
  ├──> Under examination         [CSO / Deputy Registrar / Registrar]
  │       ├──> Queries raised    [Deputy Registrar / Registrar] ──> Under examination
  │       ├──> Awaiting consent  [Deputy Registrar / Registrar / CSO] ──> Under examination
  │       ├──> Awaiting payment  [Deputy Registrar / Cashier] ──> Under examination / Approved
  │       ├──> Rejected          [Deputy Registrar / Registrar] (terminal; reason required)
  │       └──> Approved          [Deputy Registrar / Registrar] (only if Gates 1–9 pass!)
  │               └──> Registered [Deputy Registrar / Registrar] (terminal; mutates register + emits Memorial & Dup CT Note!)
  ├──> Returned                  [CSO / Doc Control] (terminal; incomplete counter return)
  └──> Cancelled                 [Registrar] (terminal; reason required)
```

Every transition:
- Validates the current role has permission for that transition.
- Appends a `StatusEvent` with timestamp, officer, remark, SLA due date, and `breach_flag`.
- Queues a simulated `SMS` and/or `Email` notification entry visible in the dealing's **Notifications** timeline AND in **Public Self-Serve Status Lookup**.
- Appends an immutable `AuditLog` entry.

### 5.4 Nine-Gate Registration Rules Engine (`RulesEngineService`)

Pure deterministic function `evaluateDealing(dealing, context): RulesEvaluation` returning `{ gates: RuleGateResult[9], canApprove: boolean, canRegister: boolean, blockers: string[] }`.

| # | Gate | Rule Logic | Indicative Anchor |
|---|---|---|---|
| 1 | **Mandatory Document Set** | Checks required `doc_type` + `doc_role` per `dealing_type` (e.g., Freehold Transfer requires Transfer + Duplicate CT; Mortgagee Sale requires Duplicate Transfer + Duplicate Title + Duplicate Mortgage + Statutory Declaration; Transmission requires Original Probate + Copy Letters of Admin; Provisional Title requires Stat Dec + CTC + Newspaper & Gazette cuttings with `>= 14` day elapsed flag; Partial/Partition requires DP + simultaneous Easement Certificate if `dp.easement_flag === true`; Vesting Order in duplicate + Survey Plan) | MoJ SOP ss.1–10 |
| 2 | **Execution Formalities** | `execution_witness_qualified === true` AND `lta_correctness_clause_signed === true`; for Transmission/Vesting Orders also require `solicitor_witnessed === true` | LTA ss.11(3)–(4), 129 |
| 3 | **TIN Validation** | Every party in `dealing.party_ids` has a non-empty valid-format dummy TIN (`^\d{2}-\d{5}-\d$`); Caveats also require `occupation` and a Fiji local `service_address` | MoJ SOP s.4, TIN rule |
| 4 | **CGT Clearance** | For Transfer (freehold/lease/mortgagee sale), Transmission/estate transfer, Partial/Partition: require a `Consent` row with `authority === 'FRCS'`, non-empty `cgt_clearance_cert_no`, and `outcome === 'Granted'` | MoJ SOP (CGT gate) |
| 5 | **Tenure Consent Chain** | Require `Granted` `Consent` row(s) matching tenure/flag: `iTaukei` lease -> `iTLTB`; `State` / `Crown` lease or caveat on State lease -> `Director of Lands`; Housing Authority sublease -> `Housing Authority`; Methodist Church Lease -> `Methodist Church Lease Committee`; `land_sales_act_applies === true` -> `Minister for Lands`. Any `Pending`/`Refused` row with `blocks_registration === true` blocks registration | LTA s.21; MoJ SOP |
| 6 | **Fee & Receipt** | Fee quote calculated > 0 (unless exempt statutory order), `receipt_no` issued and not reversed | RFP Stage 1B; MoJ SOP |
| 7 | **Title Registrable State** | Every affected `Title` has `current_status === 'Active'` (or `'Provisional'` where converting) — block if `'Cancelled'` or `'Superseded'` | LTA s.38 |
| 8 | **Conflicts & Caveats** | Check active `Caveat` (`status === 'Registered'`) on affected title(s) — **freeze** transfers/mortgages/leases unless dealing type is caveat withdrawal/removal/court order (or explicit consent recorded). Check conflicting pending/registered dealings (e.g., cannot discharge a mortgage that isn't `Registered`) | LTA Part XVII ss.106–117; s.32 |
| 9 | **Duplicate CT Handling** | For dealings requiring production of duplicate CT, require either a `Duplicate` CT document on file (except subsequent partial/partition transfers after the first) or an explicit provisional/replacement application flag; track `duplicate_ct_returned` on completion | LTA s.25; MoJ SOP |

**On `registerDealing()`** (only when `canRegister === true` and actor is `DEPUTY_REGISTRAR` or `REGISTRAR`):
- Generate `registration_datetime` (current clock + second precision) and `memorial_no` (`MEM-2026-XXXXX`).
- Assign `priority_no` = `max(existing priority_no on title) + 1`.
- Append new versioned register records (close old row with `valid_to = registration_datetime`, append new row with `valid_from = registration_datetime`, `valid_to = null`) according to `dealing_type`:
  - Transfer -> close old `RegisteredProprietor`, insert new `RegisteredProprietor`, update `Title.last_amended`.
  - Mortgage / Charge / Lease -> insert new `Interest` with `registration_datetime` & `priority_no`.
  - Discharge / Release -> close matching `Interest` (`status: 'Discharged'`, `discharge_dealing_id`).
  - Caveat -> insert `Caveat` (`status: 'Registered'`) and `Interest` mirror entry.
  - Withdrawal / Removal / Court Order removal -> set `Caveat.status` (`Withdrawn`/`Removed`), preserve `priority_no` history of remaining interests (R-03).
- Emit printable **Memorial Endorsement** & **Duplicate Certificate of Title Note** (`LTA ss.24–25`).

### 5.5 Fee Calculation & Receipting (`FeeCalculatorService`)

Illustrative FJD schedule (all values stored as integer cents, editable in config):
- **Flat per-dealing**: e.g., Caveat, Withdrawal, Discharge, Certified True Copy, Public/Business Search.
- **Per-lot**: e.g., New CT, Partial/Partition Transfer, Deposited Plan lot fee.
- **Per-plan**: Deposited Plan base lodgement fee.
- **Consideration-banded** (for Transfers, Mortgagee Sale, Partial/Partition): e.g., `<= FJD 100,000`, `100,001–500,000`, `500,001–1,000,000`, `> 1,000,000`.
- **Tax line**: configurable VAT/tax rate basis points (default showcase `0%` exempt or `15%` toggle clearly labelled `"Illustrative"`).
- **Receipting**: Issue sequential mock receipt `RCP-2026-XXXX`, associate `cashier_id`, `payment_method`, `financial_year` (`FY2026/27`), `period`. Support **Reversal** (`reversed_receipt_no` + mandatory `reversal_reason` — never delete original receipt row!).

### 5.6 Redaction Rules (`RedactionService` — R-44)

Applied **in the service layer** before returning any object to `/public`:
- **Expose**: `tracking_reference`, `dealing_type`, `status`, sanitized status milestone timeline (dates + stage label, **no internal officer names or remarks**), `title_number`, `tenure_type`, `estate_type`, `land_description`, `lot_number`, `dp_number`, `registered_proprietor.name_as_registered` (per public register inspection principle), `encumbrance_summary`, `interest_type` + `registration_datetime` + `priority_no` + `status`, active `caveat_no` + `status`.
- **Redact / Omit**: `tax_id_number` (TIN), `id_number`, `date_of_birth`, `phone`, `email`, `service_address` (show `"On record (redacted)"`), `amount_secured_cents`, `consideration_amount_cents`, `query_note`, `rejection_reason` details beyond generic status, `officer_id`/names, `ip_masked`, and any `Document` with `access_classification !== 'Public'`.

### 5.7 SOP-004 Public & Business Search Hand-Offs

Match both source forms verbatim in field structure:
- **Business Search Form** (`SOP004-BUSINESS-TITLE-SEARCH-FORMS-V1.0.md`): `Time In`, `Business No`, `Presented By` (Firm/Company + Address), `Contact Number`, `Email`, `Date`, `District` (for district requests), table of **up to 10 rows** (`Title No / Lease No / Dealing No` + official remarks), `Cost $`, `Comments`.
- **Public Search Form** (`SOP004-PUBLIC-TITLE-SEARCH-FORM-V1.0.md`): `Time In`, `Public No`, `Presented By` (Name), `Contact Number`, `Email`, `Date`, `District`, table of **up to 4 rows** (`Title No / Dealing No / Plan No / Name of Owner / Search Details` + official remarks), `Cost $`, `Comments`.
- **4 Official-Use Hand-Off Signatures** (each records dummy officer name + role + timestamp in workflow):
  1. CSO — *when assigning the search*
  2. Search Officer — *when receiving documents from Doc Control (if any)*
  3. Search Officer — *when handing to Cashier*
  4. Doc Control Officer — *when receiving documents back from Search Officer (if any)*

### 5.8 As-At Date Register Snapshot (`TitleSnapshotService` — R-01, R-09)

Given `(titleId, asAtIso)`:
- Select `Title` revision where `valid_from <= asAt && (valid_to === null || valid_to > asAt)`.
- Filter `RegisteredProprietor`, `Interest`, and `Caveat` rows with the same interval predicate.
- Sort active `Interest` rows by `registration_datetime ASC, priority_no ASC`.
- Display a subtle banner when viewing a past date: `"Historical Register View — as at <timestamp> (Fiji Time)"` vs `"Current Register View"`.

---

## 6. Spatial Data Preprocessing & Privacy Plan (`../spatial/` -> `tdis/public/tdis-spatial.geojson`)

> **Status: GENERATED.** Re-run anytime with `python3 tdis/scripts/prepare-spatial-data.py` (uses streaming JSON parsing + antimeridian-safe iterative Douglas-Peucker simplification — zero external Python package deps).

### Consolidated Output File (`tdis/public/tdis-spatial.geojson`)

- **Total features**: `36,618` (`FeatureCollection`, CRS84 lon/lat, RFC 7946 compact JSON)
- **Size**: **`14.13 MB` raw / `1.75 MB` gzipped** (reduced from `~427 MB` raw source files; **99.6%** gzipped reduction; GitHub Pages serves static JSON gzipped)
- **Foreign-member `metadata` object** embedded at top level of the GeoJSON (ignored safely by MapLibre GL, read directly by `SpatialDataService` for hub presets, notices, counts, and stripped-field audit)
- **Verified checks**: `bad_geom: 0`, `antimeridian_span: 0`, `email_hits: 0`, `personal_title_hits: 0`, zero banned PII keys across all 36,618 features.

### Verified Layer Breakdown (Generated 2026-12-22)

| `layer` value | Source File(s) | Features | Vertices | `hub` value(s) | Simplification & Notes |
|---|---|---|---|---|---|
| `parcel` | `parcels_59.geojson` (233.7 MB raw) | **29,012** | 215,005 | `suva` (**10,279**; 367 w/ `titleRef`), `nadi` (**12,176**; 210 w/ `titleRef`), `labasa` (**6,557**; 19 w/ `titleRef`) | `tol=0.000018°`, 5 decimals; **161 mis-tagged Tikina outliers excluded** (`suva: 90` incl. Labasa/Deuba/Tavua, `nadi: 26`, `labasa: 45`). Tenures: `State: 11,202`, `Freehold: 9,548`, `iTaukei: 8,150`, `Other: 111`, `Foreshore: 1`. |
| `foreshore_lease` | `foreshore_lease_28.geojson` (1.6 MB raw) | **292** | 8,601 | `national` | `tol=0.00005°`, 5 decimals; **`Applicant` & editor fields stripped**; `syntheticApplicant: true` (attach dummy applicant in TS by `oid`). |
| `itaukei_lease_to_state` | `itaukei_lease_to_state_6.geojson` (2.5 MB raw) | **830** | 16,951 | `national` | `tol=0.00005°`, 5 decimals (1 degenerate/empty geometry dropped from 831); **ALL source domain attributes are NULL** — marked `synthetic: true` (generate dummy Lease/TLTB/Ministry/Term metadata in TS by `oid`). |
| `tenure_overview` | `freehold_land_tenure_18.geojson` (15.6 MB) + `state_land_tenure_17.geojson` (7.1 MB) + `itaukei_land_tenure_19.geojson` (85.7 MB) | **6,484** (`Freehold: 680`, `State: 236`, `iTaukei: 5,568`) | 45,541 | `national` | Freehold/State: `tol=0.0015°`, `min_area=4e-6`, 4 dec; iTaukei: `tol=0.0028°`, `min_area=1.2e-5`, 4 dec. `MATAQALI` & editor fields stripped. |

*(Cross-reference only — not bundled separately: `freehold_parcels_43.geojson` [44.1 MB] and `state_land_parcels_58.geojson` [36.5 MB], already represented by `parcels_59.geojson` hubs.)*

### Exact Feature Property Schema (`tdis-spatial.geojson`)

Every feature omits null/empty keys for compactness and includes `layer`, `hub`, `oid`, `tenure`.

- **`parcel`**: `layer: 'parcel'`, `hub: 'suva'|'nadi'|'labasa'`, `oid`, `tenure`, `lot?`, `plan?`, `titleRef?`, `landName?`, `landType?` *(kept only when distinct from canonical tenure, e.g. `State Schedule A`, `State Land Without Title`)*, `areaHa?`, `purpose?`, `province?`, `island?`, `dtcpRef?`, `verified?`. *(Redundant `tikina` omitted because `hub` implies it.)*
- **`foreshore_lease`**: `layer: 'foreshore_lease'`, `hub: 'national'`, `oid`, `tenure: 'Foreshore'`, `fileHeader?`, `description?`, `status`, `leaseNo?`, `dateIssued?`, `fileStatus?`, `verified?`, `areaM2?`, `syntheticApplicant: true`.
- **`itaukei_lease_to_state`**: `layer: 'itaukei_lease_to_state'`, `hub: 'national'`, `oid`, `tenure: 'iTaukei'`, `areaM2?`, `synthetic: true`.
- **`tenure_overview`**: `layer: 'tenure_overview'`, `hub: 'national'`, `oid`, `tenure: 'Freehold'|'State'|'iTaukei'`, `ref?` *(clean `CG*`/`NG*`/`NLC*` ref only)*, `landName?` *(State only)*, `province?`, `areaHa?` *(iTaukei only)*.

**Enforced stripped fields (`BANNED_KEYS` assertion in script)**: `applicant`, `comments`, `created_da`, `created_date`, `created_us`, `created_user`, `creator`, `editor`, `globalid`, `last_edi_1`, `last_edite`, `last_edited_date`, `last_edited_user`, `mataqali`, `surveyorname`, `verifyingofficer`.

### Tenure Normalization (`tenure-normalizer.ts` & preprocessor)

Map raw inconsistent values case-insensitively:
- `'freehold' | 'freehold land' | 'private freehold' | 'private freehold land' | 'f' | 'freehld' | 'frehold' | 'frewhold'` -> `'Freehold'`
- `'state' | 'state land' | 'state freehold land' | 'state land without title' | 'state schedule a' | 'crown'` -> `'State'`
- `'itaukei' | 'itaukei land' | 'it'` -> `'iTaukei'`
- `'state foreshore' | 'state foreshore land' | 'foreshore'` -> `'Foreshore'`
- Blank / other -> `'Other'`

### Antimeridian & Verified Hub Camera Presets (from `metadata.hubs`)

- **Fiji Overview**: `[178.4, -17.6, zoom 7.2]`
- **Suva HQ**: `[178.445, -18.129, zoom 13.0]` (`10,279` parcels, `367` w/ `titleRef`)
- **Nadi**: `[177.439, -17.776, zoom 12.5]` (`12,176` parcels, `210` w/ `titleRef`)
- **Labasa**: `[179.370, -16.434, zoom 12.5]` (`6,557` parcels, `19` w/ `titleRef`)
- Preprocessor unwraps ring longitudes continuously before Douglas-Peucker simplification and wraps back to `[-180, 180]`; `antimeridian_span` verified at `0`.

*(Performance note: If a leaner raw payload is ever needed later for low-RAM devices, re-run `scripts/prepare-spatial-data.py` with urban-core bbox clipping or split into PMTiles.)*

---

## 7. Mapping Setup (`@maplibre/ngx-maplibre-gl` v22 + ESRI Satellite XYZ)

### `angular.json` Assets & Styles

Add to `projects.tdis.architect.build.options`:
- `styles`:
  - `"node_modules/ng-zorro-antd/ng-zorro-antd.variable.min.css"`
  - `"node_modules/maplibre-gl/dist/maplibre-gl.css"`
  - `"src/styles.css"`
- `assets` (alongside existing `public` entry):
  - `{ "glob": "maplibre-gl-worker.mjs", "input": "node_modules/maplibre-gl/dist", "output": "/" }`
  - `{ "glob": "maplibre-gl-shared.mjs", "input": "node_modules/maplibre-gl/dist", "output": "/" }`

### `app.config.ts`

```ts
provideRouter(routes, withHashLocation()),
provideNzI18n(en_US),
provideNzIcons(TDIS_ICONS), // curated subset from @ant-design/icons-angular/icons
provideMaplibreWorker('maplibre-gl-worker.mjs'),
```

### ESRI Satellite XYZ Style Object (No API Key Required)

```ts
export const ESRI_SATELLITE_STYLE: StyleSpecification = {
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
  layers: [
    {
      id: 'esri-world-imagery-layer',
      type: 'raster',
      source: 'esri-world-imagery',
    },
  ],
};
```

> Note: Handle offline/blocked imagery tiles gracefully via `map.error` listener (show a subtle non-blocking toast/indicator that satellite tiles require network access while vector parcel/tenure overlays continue to render cleanly over a muted slate background!). Do **not** add an unrequested offline-sync simulation feature (R-43).

### Single GeoJSON Source & Zoom-Banded Overlay Layers

Fetch `new URL('tdis-spatial.geojson', document.baseURI)` **once** in `SpatialDataService` (with a loading progress/state signal), register **one** `<mgl-geojson-source id="tdis-spatial" [data]="spatialFc()">`, and drive every overlay using MapLibre `filter` expressions so the worker tiles the geometry once:

| Layer ID | MapLibre `filter` Expression | Visibility | Fill / Stroke Color | Label / Accessibility |
|---|---|---|---|---|
| `tenure-overview-fill` / `-line` | `['==', ['get', 'layer'], 'tenure_overview']` | `z 5 – 12.5` (fade out as parcels appear) | `match ['get', 'tenure']`: Freehold `#2563eb` · State `#0d9488` · iTaukei `#d97706` (fill opacity `0.25–0.35`, subtle outline) | Toggled in Layer Panel with swatches |
| `itaukei-lease-to-state-fill` / `-line` | `['==', ['get', 'layer'], 'itaukei_lease_to_state']` | `z >= 9` | Plum/Violet `#7c3aed` (`0.32` fill, `#ede9fe` stroke) | Badge in drawer: `"Synthetic Showcase Attributes (Source Null)"` |
| `foreshore-lease-fill` / `-line` | `['==', ['get', 'layer'], 'foreshore_lease']` | `z >= 8` | Cyan `#0891b2` (`0.35` fill, `#cffafe` stroke) | Click opens inspector showing dummy applicant mapped by `oid` |
| `parcels-fill` / `-line` | `['==', ['get', 'layer'], 'parcel']` | `z >= 11.5` | Same tenure hues (`0.22` fill, crisp `1.2px` stroke legible over satellite imagery) | Optionally filter by `hub` (`'suva'\|'nadi'\|'labasa'`); highlight seeded Titles, **Active Caveat** `#dc2626` border, **Pending Dealing** amber dashed border |
| `selected-parcel-line` | `['==', ['get', 'oid'], selectedOid]` (+ matching `layer`) | Always on top | High-contrast yellow `#facc15` `3px` outline | Synced with URL query param `?parcel=` / `?title=` |

---

## 8. Visual Design System & Fiji MoJ Civic Theme

Build on `ng-zorro-antd/ng-zorro-antd.variable.min.css` with custom CSS variables in `src/styles.css` (light, crisp, authoritative government registry aesthetic — high contrast WCAG AA):

- **Primary Navy** (Fiji civic authority): `#0B3558` (hover `#134A78`, active `#082742`, subtle tint `#EBF2F8`)
- **Secondary Teal** (Pacific / geospatial accent): `#0F766E` (hover `#115E59`)
- **Surface / Neutral**: App canvas `#F4F6F9`, Cards `#FFFFFF`, Borders `#D9E1EA`, Body text `#1E293B`, Muted text `#475569` (ensure `>= 4.5:1` contrast!)
- **Prototype Notice Ribbon**: Deep amber/gold bar `#FEF3C7` background, `#78350F` text, bottom border `#D97706` — unmistakable without looking broken.
- **Semantic Status**: Success `#15803D` · Warning `#B45309` · Error/Caveat/Blocked `#B91C1C` · Info `#0369A1` (always accompanied by Ant icon + explicit label text).
- **Typography**: System sans stack (`"Inter", "Segoe UI", system-ui, -apple-system, sans-serif`), tabular numerals (`font-variant-numeric: tabular-nums`) for CT numbers, registration timestamps, priority numbers, and FJD currency amounts.
- **Print Stylesheet (`@media print`)**: Hide nav sidebar, top bar, role switcher, prototype ribbon? No — keep a subtle `"SAMPLE / PROTOTYPE — NOT AN OFFICIAL LEGAL INSTRUMENT"` watermark on printed Certified True Copy, Memorial, Duplicate CT Note, SOP-004 forms, and Fee Receipts!

---

## 9. Screen & Route Specifications (All Lazy-Loaded)

| Route | Component | Key Capabilities |
|---|---|---|
| `/` | Redirect | Redirects to `/dashboard` |
| `/public` | `PublicPortalPage` | Clean public header (link back to Internal Demo). Two `nz-tab` panels: **(1) Self-Serve Status Lookup** by tracking reference (e.g., `LDG-2026-000102`) showing stage stepper, SLA target, simulated SMS/email notifications sent (redacted); **(2) SOP-004 Public / Business Search** form + live **redacted** register result card + print preview. |
| `/dashboard` | `DashboardPage` | Registrar Overview: `nz-statistic` KPI cards (Active Lodgements, Registered Today, Blocked by Consent/CGT, Active Caveats, Avg Turnaround, Illustrative Revenue FJD), status breakdown bar/table, SLA breach alerts, office workload split (Suva HQ / Nadi / Labasa), Digitisation progress (`~95% pre-scanned baseline` from `NOTES.txt`), quick action links to seeded demo scenarios! |
| `/map` | `MapExplorerPage` | Full-height `ngx-maplibre-gl` canvas over ESRI World Imagery XYZ. Floating/collapsible Layer & Legend Panel (opacity slider, toggles for Tenure Overview, Hub Parcels, Foreshore, iTaukei Lease-to-State, Caveat Highlight, Pending Dealings), Hub jump buttons (Fiji / Suva / Nadi / Labasa), search box (CT / Lot / DP / Dummy Proprietor), clickable parcel -> **Inspector Drawer** (showing 3-record summary, tenure, area, linked Title Folio, active Caveats/Interests, `"Open Title Folio"`, `"Start Lodgement"`). |
| `/titles` | `TitlesListPage` | Searchable `nz-table` of seeded Titles by CT number, Lot, DP, District, Tenure, Status, Caveat indicator, Duplicate CT issued flag. |
| `/titles/:titleNumber` | `TitleFolioPage` | Authoritative folio view with **As-At Date** selector/slider, **3-Record Tabs**: *(a) Register Folio* (Proprietors, Tenure, Encumbrances/Interests sorted strictly by `registration_datetime ASC, priority_no ASC`, Caveats, Memorials, History), *(b) Instruments & Dealings* (inert vs registered evidence), *(c) Parcel & Plan* (mini `ngx-maplibre-gl` preview + DP details), *(d) Evidence Documents* (labelled *"Evidence Only — Not the Register"* + mock SHA-256 hash & custody timeline). Actions: **Print Certified True Copy**, **View Duplicate CT Note**, **Open on Full Map**, **Lodge Dealing**. |
| `/lodgements/new` | `LodgementWizardPage` | `nz-steps` Signal Forms wizard: **(1) Dealing Type & Title(s)** (pick from priority interactive templates — Freehold Transfer, Transfer of iTaukei/State Lease, Mortgage, Discharge, Caveat, New CT — plus catalog preview of all ~28 schema dealing types); **(2) Parties, TIN & Execution** (dummy party picker + new dummy party inline, local address check for caveats, qualified witness & LTA correctness clause checkboxes); **(3) Evidence & Consents** (check required docs by `doc_role`, FRCS CGT cert, tenure-driven consent checklist); **(4) Fee Quote & Submit** (live `FeeCalculatorService` breakdown in FJD, generates tracking ref `LDG-2026-XXXXXX`, sets `Received`, queues simulated SMS/email notification, opens detail view). |
| `/workflow` | `WorkflowQueuePage` | Role-filtered queue (`nz-table` + quick tabs: `My Role Queue`, `All Active`, `Blocked / Awaiting Consent`, `Queries`, `Registered`). Shows tracking ref, dealing type, title(s), tenure, SLA badge, blocker count. |
| `/workflow/:dealingId` | `DealingDetailPage` | Two-column workspace: left = dealing facts, documents + custody, consents tracker (toggle mock `Granted`/`Refused`/`Pending` to showcase live rules re-evaluation!), fee & receipt issuance/reversal drawer, status transition buttons gated by active Role, notifications log; right = live **9-Gate Rules Engine Panel**, Register-Action preview (`"What will change upon Registration"`), **Approve / Register** button (Registrar/Deputy Registrar only, blocked until 9/9 pass), **Print Memorial & Duplicate CT Note** once registered. |
| `/searches` | `SearchesWorkbenchPage` | Internal SOP-004 workbench matching both Business (10 rows) and Public (4 rows) forms, **4-Step Official-Use Signature Strip** (interactive sign-off per active role), side-by-side **Internal vs Redacted Public Preview** toggle, Certified True Copy issuance & inspection log (`LTA s.36` indicative). |
| `/registers` | `RegistersPage` | Light read-only tabbed view for non-Torrens registers & plans: **Deeds** (Registration Act 1879), **Charitable Trusts** (1945 Act), **Religious Bodies** (1881 Act), **Deposited Plans** (`easement_flag` + Lands/DTCP approval). |
| `/digitisation` | `DigitisationPage` | Pipeline overview reflecting `NOTES.txt`: **~95% pre-scanned PDFs on Digitisation Server** indexed by CT/Lease/Deed only; mock **Scan-Index-QA Queue** with OCR confidence, exception reasons, image-quality flags, human verification preview; **Legacy Migration Summary** (TDRS SQL Server 2000 / Win Server 2003 & pre-2005 MS-DOS records reconciliation counts). |
| `/audit` | `AuditLogPage` | Filterable immutable table of every `AuditLog` event (seeded history + live session reads, searches, role switches, transitions, registrations, receipts, reversals). Export JSON preview (client-side view only, no upload). |

---

## 10. Dummy Seed Data & Showcase Scenarios (`src/app/data/`)

All seed records must be **100% synthetic** and linked to real `titleRef` / `lot` / `plan` / `oid` entries pulled from `public/tdis-spatial.geojson` (`parcel`, `foreshore_lease`, and `itaukei_lease_to_state` features).

### Required Pre-Seeded Demo Scenarios (Visible on Dashboard Quick-Links)

1. **Ready-to-Register Freehold Transfer**: All 9 gates green (`Deputy Registrar` / `Registrar` can click Register -> watches Memorial, Duplicate CT Note, Append-only Proprietor update, As-At history & Audit Log fire live!).
2. **Blocked Freehold Transfer (Missing CGT)**: FRCS CGT clearance `Pending` -> Gate 4 red, Register button disabled until demo user records mock CGT clearance.
3. **iTaukei Lease Transfer (Awaiting iTLTB Consent)**: Demonstrates tenure-driven Gate 5 consent chain.
4. **State Lease Transfer (Awaiting Director of Lands + Land Sales Act Flag)**: Demonstrates dual consent gate (Director of Lands + Minister for Lands).
5. **Caveat Freeze Scenario**: Active `Caveat` on a Suva parcel blocks a queued Mortgage registration (Gate 8 red); demonstrates withdrawal/court order flow preserving priority.
6. **Priority Ordering Scenario**: Title with 2 registered Mortgages (timestamps seconds apart) + Lease + Easement -> visually proves priority = `registration_datetime`, not `instrument_date`.
7. **Rectification Preview** (Registrar only): Error/omission pathway showing append-only history preserved (old row closed, new row inserted, compensation note retained).
8. **SOP-004 Business Search (Mid-Hand-Off)** + **Public Search (Completed & Redacted)**: Shows 4-step CSO/Doc Control/Search Officer/Cashier signatures and redaction comparison.
9. **Digitisation Exception & Legacy Migration Records**: Pre-scanned PDF with low OCR confidence awaiting human QA + TDRS/MS-DOS reconciliation items.
10. **Secondary Registers**: Sample Deeds (1879), Charitable Trust (1945), Religious Body (1881), and Deposited Plan with `easement_flag = true`.
11. **Foreshore Lease & iTaukei Lease-to-State Spatial Features**: Linked by `OBJECTID` with dummy applicant / synthetic lease metadata clearly flagged.

---

## 11. Requirements Traceability Matrix (`../schema/Torrens_TDIS_Requirements.csv`)

| Req ID | Area | Prototype Disposition | Where Demonstrated |
|---|---|---|---|
| R-01 | Register of record (append-only, as-at) | Interactive Showcase | `/titles/:titleNumber` (As-At snapshot + 3-record tabs) |
| R-02 | Effect on registration (not execution) | Interactive Showcase | `/workflow/:dealingId` + `WorkflowService` |
| R-03 | Priority = registration timestamp | Interactive Showcase | Title Folio priority table + Caveat removal demo |
| R-04 | No notice / unregistered trusts | Enforced in Model/UI | Only registered interests render on Title Folio |
| R-05 | Fraud exception & rectification | Light Interactive Preview | Registrar action on `/titles/:titleNumber` (append-only) |
| R-06 | Guarantee / indemnity evidence | Interactive Showcase | Retained audit + history + document hashes |
| R-07 | Execution formalities | Interactive Showcase | Lodgement Wizard + Rules Engine Gate 2 |
| R-08 | Memorial / duplicate CT note | Interactive Showcase | Generated & printable on registration |
| R-09 | History of dealings | Interactive Showcase | Title Folio History tab + As-At Date |
| R-10 | Registrar's discretion (no auto-approve) | Enforced Rule | `DEPUTY_REGISTRAR`/`REGISTRAR` required; zero auto-approve |
| R-11 | Transfer (freehold) | Interactive Showcase | Lodgement template + Scenario #1 & #2 |
| R-12 | Transfer of lease | Interactive Showcase | Lodgement template + Scenario #3 & #4 |
| R-13 | Mortgagee sale | Catalog + Rules Support | Dealing selector + Gate 1 doc requirements |
| R-14 | Transmission by death / estate | Catalog + Rules Support | Dealing selector + solicitor witness + probate Gate 1/2 |
| R-15 | Mortgage / variation / discharge | Interactive Showcase | Lodgement template + Priority Scenario #6 |
| R-16 | Caveats (lodge/remove/withdraw/court) | Interactive Showcase | Lodgement template + Caveat Freeze Scenario #5 |
| R-17 | Charges / release | Catalog + Rules Support | Dealing selector + TIN Gate 3 |
| R-18 | Leases + re-entry / surrender | Catalog + Seeded View | Seeded lease interest + DP/map link |
| R-19 | Deposited plans | Light Preview + Rules | `/registers` DP tab + per-lot/per-plan fee calc |
| R-20 | Provisional title / lease | Catalog + Rules Support | Gate 1 (14-day newspaper/gazette cutting check) |
| R-21 | Partial / partition transfer | Catalog + Rules Support | DP `easement_flag` -> simultaneous easement cert rule |
| R-22 | Judgments / court orders | Catalog + Rules Support | Lodgement slip title ref validation |
| R-23 | Vesting orders | Catalog + Rules Support | Duplicate + solicitor/CoO witness Gate 1/2 |
| R-24 | New Certificate of Title | Interactive Showcase | Lodgement template + per-lot fee |
| R-25 | Consents & clearances (first-class gate) | Interactive Showcase | `Consent` entity + Gate 5 + interactive consent toggle |
| R-26 | Tax (TIN + CGT clearance) | Interactive Showcase | Gate 3 (TIN) + Gate 4 (FRCS CGT) |
| R-27 | Fees & receipting / reversals | Interactive Showcase | `FeeCalculatorService` + Cashier receipt/reversal UI |
| R-28 | Searches (Business & Public SOP-004) | Interactive Showcase | `/searches` + `/public` |
| R-29 | Certified copies & duplicate CT tracking | Interactive Showcase | Printable CTC preview + dup CT custody flag |
| R-30 | Public access / inspection log | Interactive Showcase | Public inspections write to `AuditLog` |
| R-31 | Workflow — Stage 1A | Interactive Showcase | `/lodgements/new`, `/workflow`, `/dashboard` |
| R-32 | Self-serve status lookup + SMS/email | Interactive Showcase | `/public` + simulated notification log |
| R-33 | Document management & custody | Light Interactive Preview | Evidence tab + `file_hash` + `chain_of_custody[]` |
| R-34 | Digitisation pipeline (~95% scanned) | Light Read-Only Preview | `/digitisation` scan-index-QA queue |
| R-35 | Registration rules engine | Interactive Showcase | `RulesEngineService` + `RulesGatePanel` (9 gates) |
| R-36 | Full register set | Light Read-Only Preview | `/registers` (Deeds, Trusts, Religious Bodies, Plans) |
| R-37 | Reporting | Light Interactive Preview | `/dashboard` KPIs, revenue by fee code, caveats, digitisation |
| R-38 | Legacy migration (TDRS / MS-DOS) | Light Read-Only Preview | `/digitisation` migration reconciliation summary |
| R-39 | Hosting / Fiji data residency | Out of Scope (Deployment) | Documented in tender response; static GH Pages showcase only |
| R-40 | UAT / ITC pentest / sprint demos | Out of Scope (Delivery) | Prototype supports sprint/tender demo walkthrough |
| R-41 | Bespoke build approach | Demonstrated | Custom Angular v22 + open-source UI/map libs only |
| R-42 | Immutable audit trail | Interactive Showcase | `AuditService` + `/audit` viewer |
| R-43 | Offline / provincial resilience | Out of Scope (Not Selected) | Noted as future Stage 1A/1B production requirement |
| R-44 | Security / RBAC / public redaction | Interactive Showcase | Role switcher + `RedactionService` on `/public` |

---

## 12. GitHub Pages Deployment & `angular.json` Plan

- **Routing**: Use `provideRouter(routes, withHashLocation())` in `app.config.ts` so deep links (e.g., `#/titles/CT12345`, `#/map`) never 404 on GitHub Pages static hosting.
- **Asset URLs**: Always fetch `tdis-spatial.geojson` via `new URL('tdis-spatial.geojson', document.baseURI)` — never hardcode `/tdis-spatial.geojson`! Same for `provideMaplibreWorker('maplibre-gl-worker.mjs')`.
- **Production Budgets (`angular.json`)**: Default starter `500kB / 1MB` will fail with `ng-zorro-antd` + `maplibre-gl`. Adjust during Phase 0 to realistic budgets (verify exact sizes after first production build):
  - `initial`: `maximumWarning: "1.5MB"`, `maximumError: "2.5MB"` (keep `maplibre-gl` inside lazy `/map` & mini-map chunks where possible!)
  - `anyComponentStyle`: `maximumWarning: "8kB"`, `maximumError: "16kB"`
- **Target Live URL**: `https://agenticpacific.com.fj/tdis`
- **Deploy Command** (when ready): `npx ng deploy --base-href=/tdis/` (using pre-installed `angular-cli-ghpages`; do not publish unprompted).
- **Note on external requests**: ESRI World Imagery XYZ tiles are fetched directly by the browser from `server.arcgisonline.com` (no API key, attribution displayed).

---

## 13. Ordered Implementation Todo Checklist

### Phase 0 — Configuration & Dependencies Setup
- [ ] Update `angular.json`: add `ng-zorro-antd.variable.min.css`, `maplibre-gl.css`, copy `maplibre-gl-worker.mjs` and `maplibre-gl-shared.mjs` to `/`, and tune production budgets.
- [ ] Update `src/index.html` title and meta description for TDIS Phase 1 Prototype (Fiji MoJ).
- [ ] Configure `src/app/app.config.ts` with `withHashLocation()`, `provideNzI18n(en_US)`, curated `provideNzIcons(...)`, and `provideMaplibreWorker('maplibre-gl-worker.mjs')`.
- [ ] Set up `src/styles.css` with Fiji MoJ civic CSS custom properties (`--ant-primary-color: #0B3558`, etc.), tenure palette tokens, tabular numerals, MapLibre sizing helpers, and `@media print` watermark styles.

### Phase 1 — Spatial Data Preprocessing (Privacy-Safe Consolidated GeoJSON) — **DONE (2026-12-22)**
- [x] Author `tdis/scripts/prepare-spatial-data.py` (streaming JSON reader + antimeridian-safe iterative Douglas-Peucker simplification) reading `../spatial/*.geojson`.
- [x] Extract `parcel` features for Suva (`10,279`), Nadi (`12,176`), and Labasa (`6,557`) with canonical `tenure`, clean cadastral refs, 161 mis-tagged Tikina outliers excluded, and all PII/editor fields stripped.
- [x] Extract `foreshore_lease` (`292` features, `Applicant` & editor fields stripped, `syntheticApplicant: true`) and `itaukei_lease_to_state` (`830` valid features, `synthetic: true`, editor fields stripped).
- [x] Extract simplified national `tenure_overview` layers (`Freehold: 680`, `State: 236`, `iTaukei: 5,568`; `MATAQALI` & editor fields stripped).
- [x] Consolidate everything into `tdis/public/tdis-spatial.geojson` with embedded `metadata` object (hub presets, counts, stripped fields, notice).
- [x] Verify size (`14.13 MB` raw / `1.75 MB` gzipped) and validate zero bad geometries, zero antimeridian spanning polygons, zero email/personal-title matches, and zero banned PII keys.

### Phase 2 — Domain Models, Utilities & Seed Data
- [ ] Create `core/models/enums.ts`, `entities.ts` (all 18 entities + `TdisSpatialProperties` matching Section 6), and `rules.ts`.
- [ ] Create `shared/utils/tenure-normalizer.ts`, `formatters.ts` (integer cents -> FJD, Fiji timestamps, TIN masking), and `validators.ts` (mock TIN, local address, LTA correctness clause).
- [ ] Harvest a curated list of real `titleRef` / `lot` / `plan` / `oid` keys from `public/tdis-spatial.geojson` (zero names!).
- [ ] Author deterministic 100% dummy seed modules under `src/app/data/` covering all 11 showcase scenarios from Section 10, `seed-fee-schedule.ts`, `seed-secondary.ts`, and `seed-audit.ts`.

### Phase 3 — Core Signal Services & Pure Domain Engines
- [ ] Implement `ClockService`, `SessionService` (mode + 6-role switcher), `AuditService` (append-only read/write log), and `RegistryStoreService` (in-memory signals + `resetDemo()`).
- [ ] Implement `FeeCalculatorService` (flat, per-lot, per-plan, consideration-banded, tax, sequential receipt, reversal).
- [ ] Implement `RulesEngineService` (all 9 gates, pure function, indicative LTA anchors).
- [ ] Implement `WorkflowService` (role-gated transitions, SLA due/breach flags, simulated SMS/email notifications, atomic `registerDealing()` emitting Memorial + Duplicate CT Note + append-only versions).
- [ ] Implement `RedactionService` (service-layer public projection) and `TitleSnapshotService` (as-at date reconstruction).
- [ ] Implement `SpatialDataService` (single-fetch loader for `tdis-spatial.geojson` resolved via `document.baseURI`, caching both `FeatureCollection` and `metadata` in signals).

### Phase 4 — Shared Components & Dual-Mode Civic Shell
- [ ] Build `PrototypeBanner`, `StatusBadge` (color + icon + text), `TenureTag`, `RulesGatePanel`, `PrintPreviewModal`, and reusable `MiniMap` (`ngx-maplibre-gl` + ESRI satellite).
- [ ] Build `AppShell` (Internal sidebar nav, top header with mode toggle Internal/Public, Role Switcher, Reset Demo button, responsive mobile drawer).
- [ ] Build `PublicShell` (clean citizen/practitioner-facing Fiji MoJ header/footer).
- [ ] Wire lazy-loaded route table in `src/app/app.routes.ts`.

### Phase 5 — GIS Title & Tenure Explorer (`/map`)
- [ ] Implement full-viewport `ngx-maplibre-gl` map with `ESRI_SATELLITE_STYLE` + attribution + graceful tile-error notice.
- [ ] Wire single `<mgl-geojson-source id="tdis-spatial">` with zoom-banded filtered layers (`tenure_overview`, `parcel`, `foreshore_lease`, `itaukei_lease_to_state`, caveat/pending overlays, selected parcel highlight).
- [ ] Build collapsible Layer/Legend Panel (toggles, opacity slider), Hub jump bar (Fiji / Suva / Nadi / Labasa), and Parcel/Title search bar.
- [ ] Build accessible Parcel Inspector Drawer linking directly to Title Folio, Map selection URL param, Caveats, and `"Start Lodgement"`.

### Phase 6 — Public Portal (`/public`) & Internal SOP-004 Search (`/searches`)
- [ ] Build Public Self-Serve Status Lookup by tracking ref (milestone timeline + simulated SMS/email delivery log, redacted).
- [ ] Build SOP-004 Public (4-row) & Business (10-row) forms using Signal Forms with redacted result cards and printable view.
- [ ] Build Internal `/searches` workbench with 4-step official-use hand-off signatures (`CSO` / `Search Officer` / `Doc Control` / `Cashier`), Internal vs Redacted Public preview toggle, and CTC / inspection logging.

### Phase 7 — Lodgement Wizard (`/lodgements/new`) & Officer Workflow (`/workflow`)
- [ ] Build Signal Forms 4-step Lodgement Wizard (dealing template + full schema catalog dropdown, parties/TIN/execution, docs/consents, live fee quote + submit).
- [ ] Build `/workflow` role-filtered queue and `/workflow/:dealingId` examination workspace with live 9-gate panel, interactive consent toggles, fee receipt/reversal drawer, role-gated transitions, and Registrar registration action generating printable Memorial & Duplicate CT Note.

### Phase 8 — Title Register Folio (`/titles`), Dashboard (`/dashboard`), Registers, Digitisation & Audit
- [ ] Build `/titles` searchable register list and `/titles/:titleNumber` folio with 3-record tabs, priority-sorted encumbrances, **As-At Date** historical snapshot control, mini parcel map, Registrar-only Rectification preview, and printable Certified True Copy / Duplicate CT Note.
- [ ] Build `/dashboard` with Registrar KPIs, queue/status breakdown, SLA alerts, office split, caveats summary, FJD revenue by fee code, digitisation `~95%` baseline card, and one-click Demo Scenario launch cards.
- [ ] Build `/registers` (Deeds 1879, Charitable Trusts 1945, Religious Bodies 1881, Deposited Plans), `/digitisation` (scan-index-QA queue + TDRS/MS-DOS migration summary), and `/audit` (filterable immutable session audit viewer).

### Phase 9 — Tests, Accessibility, Privacy Verification & Build Gate
- [ ] Update `src/app/app.spec.ts` to match new shell and add Vitest unit tests for `TenureNormalizer`, `FeeCalculatorService`, `RulesEngineService` (all 9 gates, including caveat freeze & CGT/consent blockers), `WorkflowService` (no auto-approve, priority ordering, append-only registration), `RedactionService`, and `TitleSnapshotService`.
- [ ] Run privacy grep audit across `public/tdis-spatial.geojson` and `src/` to confirm zero real personal names, emails, or TINs leaked.
- [ ] Verify WCAG AA contrast, keyboard navigation, drawer/modal focus trap, icon-button `aria-label`s, non-color status indicators, and AXE checks on key routes (`/dashboard`, `/map`, `/titles/:id`, `/workflow/:id`, `/public`).
- [ ] Run `npm test` and `npm run build` (production build with zero errors, verify budgets and lazy chunking).
- [ ] Smoke-test built `dist/tdis/browser/` under a simulated sub-path (confirming MapLibre worker `.mjs` and `tdis-spatial.geojson` load without 404s and tiles render).
- [ ] Prepare concise 5-minute tender demo walkthrough script covering the pre-seeded scenarios.

---

## 14. Verification & Definition of Done

1. `npm test` passes (core domain engine + redaction + snapshot + shell tests green).
2. `npm run build` succeeds cleanly with configured production budgets.
3. No persistence anywhere (grep check confirms zero `localStorage` / `sessionStorage` / `indexedDB` / HTTP write calls).
4. Zero real personal names in `tdis/public/tdis-spatial.geojson` or `tdis/src/`.
5. ESRI World Imagery XYZ tiles render via MapLibre GL v6 worker (`maplibre-gl-worker.mjs` + `maplibre-gl-shared.mjs` both served with HTTP 200) and all filtered layers from `tdis-spatial.geojson` render across Suva, Nadi, Labasa, Foreshore Leases, iTaukei Lease-to-State, and national tenure overview.
6. Registering Scenario #1 as `DEPUTY_REGISTRAR`/`REGISTRAR` updates the append-only folio, increments priority timestamp, preserves historical **As-At Date** view, emits printable Memorial & Duplicate CT Note, logs simulated SMS/email notification, and records immutable `AuditLog` entries — and all resets cleanly on browser reload.
7. `/public` exposes strictly redacted DTOs (zero TINs, contact numbers, internal officer names, or restricted documents).
8. `PROTOTYPE / TENDER SHOWCASE — Dummy personal data. No changes are saved or persisted.` notice is clearly visible in both modes.

---

## 15. Open Questions to Confirm with MoJ (For Tender Response — Non-Blocking for Prototype)

Tracked from `../schema/Torrens_TDIS_Research_and_Fields.md` §B.10 (confirm during tender clarifications / inception):

1. Will TDIS *replace* the register of record or run alongside it during transition, and who signs off cutover?
2. What is the exact legacy TDRS (SQL Server 2000) extract format, and how much remains paper-only beyond the ~95% already scanned to PDF?
3. Which district land offices and BDM offices are in Phase 1 scope, and what are their connectivity profiles?
4. Is online lodgement by practitioners in or out of Phase 1, or is capture counter-only?
5. Who owns the fee schedule — fixed in the Act/regulations or set administratively by MoJ?
6. What is the approved retention schedule and disposition rule for scanned source records?
7. Is the deeds register (Registration Act 1879) in scope for the same search surface, or separate?
8. *(Legal review)* Confirm every indicative Land Transfer Act [Cap 131] section citation against the authoritative Cap 131 text (`../markdown/LandTransferAct-141.md`) prior to BRD/contract sign-off.
9. *(Note)* Scanner hardware recommendation only — procurement/costing excluded per `../NOTES.txt`.

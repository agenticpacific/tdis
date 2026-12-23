import { signal, Service } from '@angular/core';
import type {
  AuditLog,
  Caveat,
  CharitableTrust,
  Consent,
  Dealing,
  Deed,
  DepositedPlan,
  Document,
  FeeRecord,
  Interest,
  MigrationRecord,
  Parcel,
  Party,
  RegisteredProprietor,
  ReligiousBody,
  Search,
  StatusEvent,
  Title,
  User,
} from '../models';
import { seedAuditLog } from '../../data/seed-audit';
import {
  seedConsents,
  seedDealings,
  seedDocuments,
  seedFeeRecords,
  seedStatusEvents,
} from '../../data/seed-dealings';
import { seedFeeSchedule } from '../../data/seed-fee-schedule';
import { seedParties, seedUsers } from '../../data/seed-parties';
import {
  seedCaveats,
  seedInterests,
  seedParcels,
  seedRegisteredProprietors,
  seedTitles,
} from '../../data/seed-registry';
import { seedSearches } from '../../data/seed-searches';
import {
  seedCharitableTrusts,
  seedDeeds,
  seedDepositedPlans,
  seedMigrationRecords,
  seedReligiousBodies,
} from '../../data/seed-secondary';
import {
  expandedAuditLog,
  expandedCaveats,
  expandedCharitableTrusts,
  expandedConsents,
  expandedDealings,
  expandedDeeds,
  expandedDepositedPlans,
  expandedDocuments,
  expandedFeeRecords,
  expandedInterests,
  expandedMigrationRecords,
  expandedParcels,
  expandedParties,
  expandedRegisteredProprietors,
  expandedReligiousBodies,
  expandedSearches,
  expandedStatusEvents,
  expandedTitles,
} from '../../data/seed-expanded';

@Service()
export class RegistryStoreService {
  readonly parties = signal<Party[]>([]);
  readonly users = signal<User[]>([]);
  readonly titles = signal<Title[]>([]);
  readonly parcels = signal<Parcel[]>([]);
  readonly depositedPlans = signal<DepositedPlan[]>([]);
  readonly registeredProprietors = signal<RegisteredProprietor[]>([]);
  readonly interests = signal<Interest[]>([]);
  readonly dealings = signal<Dealing[]>([]);
  readonly consents = signal<Consent[]>([]);
  readonly caveats = signal<Caveat[]>([]);
  readonly searches = signal<Search[]>([]);
  readonly deeds = signal<Deed[]>([]);
  readonly charitableTrusts = signal<CharitableTrust[]>([]);
  readonly religiousBodies = signal<ReligiousBody[]>([]);
  readonly feeSchedule = signal(seedFeeSchedule);
  readonly feeRecords = signal<FeeRecord[]>([]);
  readonly documents = signal<Document[]>([]);
  readonly statusEvents = signal<StatusEvent[]>([]);
  readonly migrationRecords = signal<MigrationRecord[]>([]);
  readonly auditLog = signal<AuditLog[]>([]);

  constructor() {
    this.resetDemo();
  }

  resetDemo(): void {
    this.parties.set([...seedParties, ...expandedParties]);
    this.users.set([...seedUsers]);
    this.titles.set([...seedTitles, ...expandedTitles]);
    this.parcels.set([...seedParcels, ...expandedParcels]);
    this.depositedPlans.set([...seedDepositedPlans, ...expandedDepositedPlans]);
    this.registeredProprietors.set([
      ...seedRegisteredProprietors,
      ...expandedRegisteredProprietors,
    ]);
    this.interests.set([...seedInterests, ...expandedInterests]);
    this.dealings.set([...seedDealings, ...expandedDealings]);
    this.consents.set([...seedConsents, ...expandedConsents]);
    this.caveats.set([...seedCaveats, ...expandedCaveats]);
    this.searches.set([...seedSearches, ...expandedSearches]);
    this.deeds.set([...seedDeeds, ...expandedDeeds]);
    this.charitableTrusts.set([...seedCharitableTrusts, ...expandedCharitableTrusts]);
    this.religiousBodies.set([...seedReligiousBodies, ...expandedReligiousBodies]);
    this.feeRecords.set([...seedFeeRecords, ...expandedFeeRecords]);
    this.documents.set([...seedDocuments, ...expandedDocuments]);
    this.statusEvents.set([...seedStatusEvents, ...expandedStatusEvents]);
    this.migrationRecords.set([...seedMigrationRecords, ...expandedMigrationRecords]);
    this.auditLog.set([...seedAuditLog, ...expandedAuditLog]);
  }
}

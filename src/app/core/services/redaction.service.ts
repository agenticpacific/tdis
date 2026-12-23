import { Service, inject } from '@angular/core';
import type { Dealing, StatusEvent } from '../models';
import type { RedactedTitleView } from '../models/rules';
import { AuditService } from './audit.service';
import { RegistryStoreService } from './registry-store.service';
import { TitleSnapshotService } from './title-snapshot.service';

export interface PublicStatusView {
  tracking_reference: string;
  dealing_type: Dealing['dealing_type'];
  status: Dealing['status'];
  title_numbers: string[];
  milestones: Array<{
    timestamp: string;
    status: StatusEvent['to_status'];
    notification_channel: StatusEvent['notification_channel'];
    delivery_status?: StatusEvent['delivery_status'];
  }>;
}

@Service()
export class RedactionService {
  private readonly store = inject(RegistryStoreService);
  private readonly snapshots = inject(TitleSnapshotService);
  private readonly audit = inject(AuditService);

  publicStatus(trackingReference: string): PublicStatusView | null {
    const dealing = this.store
      .dealings()
      .find((record) => record.tracking_reference === trackingReference);
    if (!dealing) {
      return null;
    }

    this.audit.record('REDACT_VIEW', 'Dealing', dealing.dealing_id);
    const titles = this.store
      .titles()
      .filter((title) => dealing.title_ids.includes(title.title_id));
    const milestones = this.store
      .statusEvents()
      .filter((event) => event.dealing_id === dealing.dealing_id)
      .map((event) => ({
        timestamp: event.timestamp,
        status: event.to_status,
        notification_channel: event.notification_channel,
        ...(event.delivery_status ? { delivery_status: event.delivery_status } : {}),
      }));
    return {
      tracking_reference: dealing.tracking_reference,
      dealing_type: dealing.dealing_type,
      status: dealing.status,
      title_numbers: titles.map((title) => title.title_number),
      milestones,
    };
  }

  publicTitle(titleId: string, asAt: string): RedactedTitleView | null {
    const snapshot = this.snapshots.atDate(titleId, asAt);
    if (!snapshot) {
      return null;
    }

    this.audit.record('REDACT_VIEW', 'Title', titleId);
    return {
      title_number: snapshot.title.title_number,
      tenure_type: snapshot.title.tenure_type,
      estate_type: snapshot.title.estate_type,
      land_description: snapshot.title.land_description,
      current_status: snapshot.title.current_status,
      registered_proprietors: snapshot.proprietors.map((proprietor) => ({
        name_as_registered: proprietor.name_as_registered,
        address_for_service: 'On record (redacted)',
      })),
      interests: snapshot.interests.map((interest) => ({
        interest_type: interest.interest_type,
        registration_datetime: interest.registration_datetime,
        priority_no: interest.priority_no,
        status: interest.status,
      })),
      active_caveat_numbers: snapshot.caveats
        .filter((caveat) => caveat.status === 'Registered')
        .map((caveat) => caveat.caveat_no),
    };
  }
}

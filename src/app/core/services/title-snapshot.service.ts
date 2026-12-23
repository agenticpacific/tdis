import { Service, inject } from '@angular/core';
import type { Caveat, Interest, RegisteredProprietor, Title } from '../models';
import { RegistryStoreService } from './registry-store.service';

export interface TitleSnapshot {
  title: Title;
  proprietors: RegisteredProprietor[];
  interests: Interest[];
  caveats: Caveat[];
}

function isEffectiveAt(
  validFrom: string,
  validTo: string | null | undefined,
  asAt: string,
): boolean {
  const timestamp = Date.parse(asAt);
  return (
    Date.parse(validFrom) <= timestamp &&
    (validTo === null || validTo === undefined || Date.parse(validTo) > timestamp)
  );
}

@Service()
export class TitleSnapshotService {
  private readonly store = inject(RegistryStoreService);

  atDate(titleId: string, asAt: string): TitleSnapshot | null {
    if (Number.isNaN(Date.parse(asAt))) {
      throw new RangeError('As-at date must be a valid ISO-8601 timestamp.');
    }
    const title = this.store
      .titles()
      .find(
        (revision) =>
          revision.title_id === titleId &&
          isEffectiveAt(revision.valid_from, revision.valid_to, asAt),
      );
    if (!title) {
      return null;
    }

    const proprietors = this.store
      .registeredProprietors()
      .filter(
        (row) => row.title_id === titleId && isEffectiveAt(row.valid_from, row.valid_to, asAt),
      );
    const interests = this.store
      .interests()
      .filter(
        (row) => row.title_id === titleId && isEffectiveAt(row.valid_from, row.valid_to, asAt),
      )
      .sort(
        (first, second) =>
          first.registration_datetime.localeCompare(second.registration_datetime) ||
          first.priority_no - second.priority_no,
      );
    const caveats = this.store
      .caveats()
      .filter(
        (row) => row.title_id === titleId && isEffectiveAt(row.valid_from, row.valid_to, asAt),
      );
    return { title, proprietors, interests, caveats };
  }
}

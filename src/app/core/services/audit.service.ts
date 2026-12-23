import { inject, Service } from '@angular/core';
import type { AuditAction, AuditLog } from '../models';
import { ClockService } from './clock.service';
import { RegistryStoreService } from './registry-store.service';
import { SessionService } from './session.service';

@Service()
export class AuditService {
  private readonly clock = inject(ClockService);
  private readonly store = inject(RegistryStoreService);
  private readonly session = inject(SessionService);
  private sequence = 1;

  record(
    action: AuditAction,
    entity: string,
    entityId: string,
    values: Pick<AuditLog, 'field' | 'old_value' | 'new_value'> = {},
  ): void {
    const user = this.session.activeUser();
    const entry: AuditLog = {
      audit_id: `AUD-DEMO-${String(this.sequence).padStart(4, '0')}`,
      entity,
      entity_id: entityId,
      action,
      ...values,
      officer_id: user.user_id,
      role: user.role,
      timestamp: this.clock.nowIso(),
      ip_masked: '10.20.x.x',
    };
    this.sequence += 1;
    this.store.auditLog.update((entries) => [...entries, entry]);
  }

  reset(): void {
    this.sequence = 1;
  }
}

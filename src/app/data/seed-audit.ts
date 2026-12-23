import type { AuditLog } from '../core/models';

export const seedAuditLog: AuditLog[] = [
  {
    audit_id: 'AUD-DEMO-001',
    entity: 'Dealing',
    entity_id: 'DEAL-DEMO-READY',
    action: 'CREATE',
    new_value: 'Synthetic demonstration dealing created',
    officer_id: 'USR-DEMO-CSO',
    role: 'CSO',
    timestamp: '2026-12-20T09:00:00+12:00',
    ip_masked: '10.20.x.x',
  },
];

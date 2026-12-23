import type { Search } from '../core/models';

const businessItems = [
  'CT 2106',
  'CL 10105',
  'CL20083',
  'CT 20096',
  'DP 2403',
  'Lot 1, S 966',
  'Mortgage dealing',
  'Lease dealing',
  'Jone Vunidawa',
  'Caveat CAV-2026-0001',
].map((query_text) => ({ query_text }));

const publicItems = ['CT 2106', 'Lot 1, S 966', 'Jone Vunidawa', 'DP 2403'].map((query_text) => ({
  query_text,
}));

export const seedSearches: Search[] = [
  {
    search_id: 'SRCH-DEMO-BUSINESS',
    search_ref: 'BUS-2026-0001',
    search_type: 'Business search',
    time_in: '09:05',
    requested_by_name: 'Sereana Tawake',
    firm_or_company: 'Qalivakabau Legal Chambers',
    address: 'Riverside Road, Suva, Fiji',
    contact_number: '+679 700 0005',
    email: 'sereana.tawake@example',
    district: 'Suva',
    items: businessItems,
    search_scope: 'Business search of synthetic demonstration references',
    results_summary: 'Demo search is in the hand-off workflow.',
    search_officer_id: 'USR-DEMO-SEARCH',
    date_requested: '2026-12-20',
    cost_cents: 2500,
    delivery_method: 'Collection',
    handoff_signatures: {},
  },
  {
    search_id: 'SRCH-DEMO-PUBLIC',
    search_ref: 'PUB-2026-0001',
    search_type: 'Public search',
    time_in: '10:10',
    requested_by_name: 'Amit Chand',
    address: 'Vunimoli Lane, Nadi, Fiji',
    contact_number: '+679 700 0006',
    email: 'amit.chand@example',
    district: 'Nadi',
    items: publicItems,
    search_scope: 'Public search of synthetic demonstration references',
    results_summary: 'Synthetic redacted search preview.',
    date_requested: '2026-12-19',
    date_completed: '2026-12-19',
    cost_cents: 1500,
    payment_method: 'Cash',
    delivery_method: 'Email',
    handoff_signatures: {},
  },
];

import { Profile } from '@/types';

export const DEMO_CUSTOMER: Profile = {
  id: 'demo-customer-local',
  email: 'demo.customer@snapslot.test',
  full_name: 'Aarav Mehta',
  phone: '+91 90000 10001',
  role: 'customer',
  city: 'Lucknow',
  wallet_balance: 800,
  created_at: '2025-01-01T00:00:00.000Z',
  is_demo: true
};

// Uses the seeded sample hotel's owner ID so the showcase contains one partner property.
export const DEMO_HOTEL_PARTNER: Profile = {
  id: 'usr-host-001',
  email: 'demo.partner@snapslot.test',
  full_name: 'Heritage Demo Partner',
  phone: '+91 90000 10002',
  role: 'host',
  city: 'Lucknow',
  wallet_balance: 0,
  created_at: '2025-01-01T00:00:00.000Z',
  is_demo: true
};

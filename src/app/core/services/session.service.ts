import { computed, signal, Service } from '@angular/core';
import type { Role } from '../models';
import { seedUsers } from '../../data/seed-parties';

@Service()
export class SessionService {
  readonly mode = signal<'internal' | 'public'>('internal');
  readonly role = signal<Role>('CSO');
  readonly users = seedUsers;

  readonly activeUser = computed(
    () => this.users.find((user) => user.role === this.role()) ?? this.users[0],
  );

  switchRole(role: Role): void {
    this.role.set(role);
  }

  switchMode(mode: 'internal' | 'public'): void {
    this.mode.set(mode);
  }
}

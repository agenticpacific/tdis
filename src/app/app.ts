import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzFooterComponent } from 'ng-zorro-antd/layout';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { filter, map } from 'rxjs';
import { ClockService } from './core/services/clock.service';
import { AuditService } from './core/services/audit.service';
import { RegistryStoreService } from './core/services/registry-store.service';
import { SessionService } from './core/services/session.service';
import { ROLES } from './core/models';
import { GovernmentMarks } from './shared/components/government-marks';
import { formatRoleLabel } from './shared/utils/formatters';

const NAV_ITEMS = [
  { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' },
  { label: 'Map Explorer', route: '/map', icon: 'environment' },
  { label: 'Title Register', route: '/titles', icon: 'book' },
  { label: 'New Lodgement', route: '/lodgements/new', icon: 'file-add' },
  { label: 'Workflow Queue', route: '/workflow', icon: 'apartment' },
  { label: 'Searches', route: '/searches', icon: 'search' },
  { label: 'Other Registers', route: '/registers', icon: 'database' },
  { label: 'Digitisation', route: '/digitisation', icon: 'scan' },
  { label: 'Audit Trail', route: '/audit', icon: 'audit' },
];

@Component({
  imports: [
    GovernmentMarks,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    ReactiveFormsModule,
    NzAlertModule,
    NzButtonModule,
    NzFooterComponent,
    NzIconModule,
    NzMenuModule,
    NzSelectModule,
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly session = inject(SessionService);
  protected readonly navItems = NAV_ITEMS;
  protected readonly roles = ROLES;
  protected readonly roleLabel = formatRoleLabel;
  protected readonly roleControl = new FormControl(this.session.role(), { nonNullable: true });
  private readonly router = inject(Router);
  private readonly store = inject(RegistryStoreService);
  private readonly clock = inject(ClockService);
  private readonly audit = inject(AuditService);

  protected readonly isPublic = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.startsWith('/public')),
    ),
    { initialValue: this.router.url.startsWith('/public') },
  );

  constructor() {
    this.roleControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((role) => {
      const previousRole = this.session.role();
      if (role === previousRole) return;
      this.session.switchRole(role);
      this.audit.record('ROLE_SWITCH', 'User', this.session.activeUser().user_id, {
        field: 'role',
        old_value: previousRole,
        new_value: role,
      });
    });
  }

  protected resetDemo(): void {
    this.store.resetDemo();
    this.clock.reset();
    this.audit.reset();
    this.session.switchRole('CSO');
    this.roleControl.setValue('CSO', { emitEvent: false });
    this.session.switchMode('internal');
    void this.router.navigateByUrl('/dashboard');
  }
}

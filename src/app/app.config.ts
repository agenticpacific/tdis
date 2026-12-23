import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { withHashLocation, provideRouter } from '@angular/router';
import { provideMaplibreWorker } from '@maplibre/ngx-maplibre-gl/config';
import { provideNzNativeDateAdapter } from 'ng-zorro-antd/core/time';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import {
  ApartmentOutline,
  AuditOutline,
  BookOutline,
  DashboardOutline,
  DatabaseOutline,
  EnvironmentOutline,
  FileAddOutline,
  ScanOutline,
  SearchOutline,
} from '@ant-design/icons-angular/icons';
import { en_US, provideNzI18n } from 'ng-zorro-antd/i18n';
import { routes } from './app.routes';

export const TDIS_ICONS = [
  ApartmentOutline,
  AuditOutline,
  BookOutline,
  DashboardOutline,
  DatabaseOutline,
  EnvironmentOutline,
  FileAddOutline,
  ScanOutline,
  SearchOutline,
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withHashLocation()),
    provideNzI18n(en_US),
    provideNzNativeDateAdapter({ locale: 'en-US' }),
    provideNzIcons(TDIS_ICONS),
    provideMaplibreWorker('maplibre-gl-worker.mjs'),
  ],
};

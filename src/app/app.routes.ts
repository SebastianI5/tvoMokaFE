import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { permissionGuard } from './core/auth/permission.guard';
import { rootGuard } from './core/auth/root.guard';
import { PERMISSIONS } from './core/auth/permissions.catalog';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layouts/public-layout/public-layout.component').then(
        (m) => m.PublicLayoutComponent,
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/auth/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/auth/register/register.component').then((m) => m.RegisterComponent),
      },
      {
        path: 'forgot-password',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/auth/forgot-password/forgot-password.component').then(
            (m) => m.ForgotPasswordComponent,
          ),
      },
      {
        path: 'reset-password',
        loadComponent: () =>
          import('./pages/auth/reset-password/reset-password.component').then(
            (m) => m.ResetPasswordComponent,
          ),
      },
      {
        path: 'verify-email',
        loadComponent: () =>
          import('./pages/auth/verify-email/verify-email.component').then(
            (m) => m.VerifyEmailComponent,
          ),
      },
      {
        path: 'confirm-deletion',
        loadComponent: () =>
          import('./pages/auth/confirm-deletion/confirm-deletion.component').then(
            (m) => m.ConfirmDeletionComponent,
          ),
      },
      {
        path: 'cancel-deletion',
        loadComponent: () =>
          import('./pages/auth/cancel-deletion/cancel-deletion.component').then(
            (m) => m.CancelDeletionComponent,
          ),
      },
      {
        path: 'legal/privacy',
        loadComponent: () =>
          import('./pages/legal/privacy/privacy.component').then((m) => m.PrivacyComponent),
      },
    ],
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layouts/app-shell/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/app/dashboard/dashboard-page.component').then(
            (m) => m.DashboardPageComponent,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/app/profile/profile-page.component').then(
            (m) => m.ProfilePageComponent,
          ),
      },
      {
        path: 'users',
        canActivate: [permissionGuard],
        loadComponent: () =>
          import('./pages/app/users/users-page.component').then(
            (m) => m.UsersPageComponent,
          ),
        data: {
          permissions: [PERMISSIONS.USERS_READ],
        },
      },
      {
        path: 'roles',
        canActivate: [permissionGuard],
        loadComponent: () =>
          import('./pages/app/roles/roles-page.component').then(
            (m) => m.RolesPageComponent,
          ),
        data: {
          permissions: [PERMISSIONS.ROLES_MANAGE],
        },
      },
      {
        path: 'settings',
        canActivate: [permissionGuard],
        loadComponent: () =>
          import('./pages/app/settings/settings-page.component').then(
            (m) => m.SettingsPageComponent,
          ),
        data: {
          permissions: [PERMISSIONS.SETTINGS_READ],
        },
      },
      {
        path: 'audit',
        canActivate: [permissionGuard],
        loadComponent: () =>
          import('./pages/app/audit/audit-page.component').then(
            (m) => m.AuditPageComponent,
          ),
        data: {
          permissions: [PERMISSIONS.AUDIT_READ],
        },
      },
      {
        path: 'forbidden',
        loadComponent: () =>
          import('./pages/app/forbidden/forbidden-page.component').then(
            (m) => m.ForbiddenPageComponent,
          ),
      },
    ],
  },
  {
    // Platform administration, outside the tenant shell on purpose: an
    // operator here belongs to no company, and borrowing a tenant's chrome
    // would blur which side of the boundary they are acting on.
    path: 'platform',
    canActivate: [rootGuard],
    loadComponent: () =>
      import('./layouts/platform-shell/platform-shell.component').then(
        (m) => m.PlatformShellComponent,
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'companies' },
      {
        path: 'companies',
        loadComponent: () =>
          import('./pages/platform/companies/companies-page.component').then(
            (m) => m.PlatformCompaniesPageComponent,
          ),
      },
      {
        path: 'companies/:id',
        loadComponent: () =>
          import(
            './pages/platform/company-detail/company-detail-page.component'
          ).then((m) => m.PlatformCompanyDetailPageComponent),
      },
      {
        path: 'audit',
        loadComponent: () =>
          import('./pages/platform/audit/platform-audit-page.component').then(
            (m) => m.PlatformAuditPageComponent,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/app/profile/profile-page.component').then(
            (m) => m.ProfilePageComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

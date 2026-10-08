import { isPlatformBrowser } from '@angular/common';
import { Component, inject, OnInit, PLATFORM_ID } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Toast } from 'primeng/toast';
import { AuthService } from './core/auth/auth.service';

const REDIRECT_WHEN_AUTHED = ['/', '/login', '/register', '/forgot-password'];

/** One-shot token routes — never bootstrap session (avoids 401→/login hijack). */
const SKIP_SESSION_PATHS = [
  '/verify-email',
  '/confirm-deletion',
  '/cancel-deletion',
  '/reset-password',
];

@Component({
  imports: [RouterOutlet, ConfirmDialog, Toast],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const path = this.router.url.split('?')[0] || '/';
    if (SKIP_SESSION_PATHS.some((p) => path === p || path.startsWith(`${p}/`))) {
      return;
    }

    this.auth.initializeSession().subscribe((user) => {
      if (!user) return;
      const current = this.router.url.split('?')[0] || '/';
      if (REDIRECT_WHEN_AUTHED.includes(current)) {
        void this.router.navigateByUrl('/app/dashboard');
      }
    });
  }
}

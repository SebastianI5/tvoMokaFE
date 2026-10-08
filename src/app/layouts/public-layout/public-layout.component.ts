import { Component, inject, OnInit } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { loadTranslocoScope } from '../../core/i18n/transloco-scope';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, TranslocoDirective],
  template: `
    <div class="public-layout" *transloco="let t; scope: 'shell'; prefix: 'shell'">
      <header class="public-header">
        <a routerLink="/" class="brand">
          <span class="brand-mark" aria-hidden="true">M</span>
          <span>tvoMOKA</span>
        </a>
        <nav>
          <a routerLink="/login">{{ t('nav.login') }}</a>
          <a routerLink="/register" class="primary-link">{{ t('nav.register') }}</a>
        </nav>
      </header>
      <main class="public-main">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .public-layout {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background: var(--tvo-canvas, #f4f6f8);
    }
    .public-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.85rem 1.5rem;
      border-bottom: 1px solid var(--p-surface-200);
      background: var(--p-surface-0);
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 700;
      font-size: 0.95rem;
      letter-spacing: -0.03em;
      color: var(--p-surface-900);
      text-decoration: none;
    }
    .brand-mark {
      display: grid;
      place-items: center;
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 8px;
      background: var(--p-primary-700);
      color: #fff;
      font-size: 0.8rem;
      letter-spacing: 0;
    }
    nav {
      display: flex;
      gap: 0.35rem;
      align-items: center;
    }
    nav a {
      color: var(--p-surface-700);
      text-decoration: none;
      font-size: 0.875rem;
      font-weight: 500;
      padding: 0.45rem 0.75rem;
      border-radius: 8px;
    }
    .primary-link {
      color: #fff;
      background: var(--p-primary-700);
      font-weight: 600;
    }
    .public-main {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem 1rem;
    }
  `,
})
export class PublicLayoutComponent implements OnInit {
  private readonly transloco = inject(TranslocoService);

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'shell').subscribe();
  }
}

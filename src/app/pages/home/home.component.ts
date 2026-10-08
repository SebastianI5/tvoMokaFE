import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { loadTranslocoScope } from '../../core/i18n/transloco-scope';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, TranslocoDirective, Button],
  template: `
    <section class="hero" *transloco="let t; scope: 'shell'; prefix: 'shell'">
      <h1>{{ t('home.title') }}</h1>
      <p>{{ t('home.subtitle') }}</p>
      <div class="actions">
        <a routerLink="/login">
          <p-button [label]="t('nav.login')" [outlined]="true" />
        </a>
        <a routerLink="/register">
          <p-button [label]="t('nav.register')" />
        </a>
      </div>
    </section>
  `,
  styles: `
    .hero {
      max-width: 40rem;
      text-align: center;
    }
    h1 {
      font-size: clamp(1.75rem, 4vw, 2.25rem);
      font-weight: 600;
      letter-spacing: -0.035em;
      line-height: 1.15;
      margin: 0 0 0.75rem;
      color: var(--p-surface-900);
    }
    p {
      margin: 0 0 2rem;
      color: var(--p-text-muted-color);
      line-height: 1.6;
    }
    .actions {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
    }
    a {
      text-decoration: none;
    }
  `,
})
export class HomeComponent implements OnInit {
  private readonly transloco = inject(TranslocoService);

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'shell').subscribe();
  }
}

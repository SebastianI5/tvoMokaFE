import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';

@Component({
  selector: 'app-forbidden-page',
  standalone: true,
  imports: [RouterLink, TranslocoDirective, Button],
  template: `
    <section class="page" *transloco="let t; scope: 'admin'; prefix: 'admin'">
      <h1>{{ title() }}</h1>
      <p>{{ description() }}</p>
      <a routerLink="/app/dashboard">
        <p-button [label]="t('forbidden.back')" />
      </a>
    </section>
  `,
  styles: `
    .page h1 {
      margin: 0 0 0.5rem;
    }
    .page p {
      margin: 0 0 1rem;
      color: var(--p-text-muted-color);
    }
  `,
})
export class ForbiddenPageComponent implements OnInit {
  private readonly transloco = inject(TranslocoService);
  readonly title = signal('');
  readonly description = signal('');

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'admin').subscribe(() => {
      this.title.set(translateInScope(this.transloco, 'admin', 'forbidden.title'));
      this.description.set(translateInScope(this.transloco, 'admin', 'forbidden.description'));
    });
  }
}

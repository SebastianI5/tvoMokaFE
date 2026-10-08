import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { AuthService } from '../../../core/auth/auth.service';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { AuthCardComponent } from '../../../shared/auth-card/auth-card.component';
import { TvoToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-confirm-deletion',
  standalone: true,
  imports: [RouterLink, TranslocoDirective, Button, AuthCardComponent],
  template: `
    <app-auth-card
      *transloco="let t; scope: 'auth'; prefix: 'auth'"
      [title]="t('confirmDeletion.title')"
      [subtitle]="t('confirmDeletion.subtitle')"
    >
      @if (loading()) {
        <p>{{ t('confirmDeletion.pending') }}</p>
      } @else if (outcome(); as text) {
        <p class="outcome">{{ text }}</p>
        @if (purgeAt()) {
          <p class="hint">{{ t('confirmDeletion.purgeAt') }}: {{ purgeAt() }}</p>
        }
        <p class="hint">{{ t('confirmDeletion.cancelHint') }}</p>
      }
      <a routerLink="/">
        <p-button [label]="t('confirmDeletion.home')" styleClass="w-full" />
      </a>
    </app-auth-card>
  `,
  styles: `
    .outcome {
      margin: 0 0 1rem;
      color: var(--p-text-muted-color);
    }
    .hint {
      margin: 0 0 0.75rem;
      color: var(--p-text-muted-color);
      font-size: 0.875rem;
    }
  `,
})
export class ConfirmDeletionComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);

  readonly loading = signal(false);
  /** Short recap kept on the page: the toast is transient. */
  readonly outcome = signal<string | null>(null);
  readonly purgeAt = signal<string | null>(null);

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    loadTranslocoScope(this.transloco, 'auth').subscribe(() => {
      const token = this.route.snapshot.queryParamMap.get('token');
      if (!token) {
        const missing = translateInScope(this.transloco, 'auth', 'confirmDeletion.missingToken');
        this.outcome.set(missing);
        this.toast.error(
          translateInScope(this.transloco, 'auth', 'toast.deletionConfirmFailed'),
          missing,
        );
        return;
      }
      this.loading.set(true);
      this.auth.confirmAccountDeletion(token).subscribe({
        next: (res) => {
          const ok = translateInScope(this.transloco, 'auth', 'confirmDeletion.success');
          this.outcome.set(ok);
          this.toast.success(
            translateInScope(this.transloco, 'auth', 'toast.deletionConfirmed'),
            ok,
          );
          this.purgeAt.set(res.purgeAt ?? null);
        },
        error: (err: unknown) => {
          const fallback = translateInScope(this.transloco, 'auth', 'confirmDeletion.failed');
          this.outcome.set(fallback);
          this.toast.error(
            translateInScope(this.transloco, 'auth', 'toast.deletionConfirmFailed'),
            err,
            fallback,
          );
        },
        complete: () => this.loading.set(false),
      });
    });
  }
}

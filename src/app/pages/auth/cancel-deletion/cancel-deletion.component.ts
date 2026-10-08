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
  selector: 'app-cancel-deletion',
  standalone: true,
  imports: [RouterLink, TranslocoDirective, Button, AuthCardComponent],
  template: `
    <app-auth-card
      *transloco="let t; scope: 'auth'; prefix: 'auth'"
      [title]="t('cancelDeletion.title')"
      [subtitle]="t('cancelDeletion.subtitle')"
    >
      @if (loading()) {
        <p>{{ t('cancelDeletion.pending') }}</p>
      } @else if (outcome(); as text) {
        <p class="outcome">{{ text }}</p>
      }
      <a routerLink="/login">
        <p-button [label]="t('cancelDeletion.login')" styleClass="w-full" />
      </a>
    </app-auth-card>
  `,
  styles: `
    .outcome {
      margin: 0 0 1rem;
      color: var(--p-text-muted-color);
    }
  `,
})
export class CancelDeletionComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);

  readonly loading = signal(false);
  /** Short recap kept on the page: the toast is transient. */
  readonly outcome = signal<string | null>(null);

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    loadTranslocoScope(this.transloco, 'auth').subscribe(() => {
      const token = this.route.snapshot.queryParamMap.get('token');
      if (!token) {
        const missing = translateInScope(this.transloco, 'auth', 'cancelDeletion.missingToken');
        this.outcome.set(missing);
        this.toast.error(
          translateInScope(this.transloco, 'auth', 'toast.deletionCancelFailed'),
          missing,
        );
        return;
      }
      this.loading.set(true);
      this.auth.cancelAccountDeletion(token).subscribe({
        next: () => {
          const ok = translateInScope(this.transloco, 'auth', 'cancelDeletion.success');
          this.outcome.set(ok);
          this.toast.success(
            translateInScope(this.transloco, 'auth', 'toast.deletionCancelled'),
            ok,
          );
        },
        error: (err: unknown) => {
          const fallback = translateInScope(this.transloco, 'auth', 'cancelDeletion.failed');
          this.outcome.set(fallback);
          this.toast.error(
            translateInScope(this.transloco, 'auth', 'toast.deletionCancelFailed'),
            err,
            fallback,
          );
        },
        complete: () => this.loading.set(false),
      });
    });
  }
}

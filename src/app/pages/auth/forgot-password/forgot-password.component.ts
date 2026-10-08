import { Component, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { AuthService } from '../../../core/auth/auth.service';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { AuthCardComponent } from '../../../shared/auth-card/auth-card.component';
import { TvoToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslocoDirective,
    Button,
    InputText,
    AuthCardComponent,
  ],
  template: `
    <app-auth-card
      *transloco="let t; scope: 'auth'; prefix: 'auth'"
      [title]="t('forgot.title')"
      [subtitle]="t('forgot.subtitle')"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
        <label for="email">{{ t('fields.email') }}</label>
        <input pInputText id="email" type="email" formControlName="email" autocomplete="email" />
        <p-button
          type="submit"
          [label]="t('forgot.submit')"
          [loading]="loading()"
          styleClass="w-full"
        />
        <p class="links">
          <a routerLink="/login">{{ t('forgot.back') }}</a>
        </p>
      </form>
    </app-auth-card>
  `,
  styles: `
    .form-stack {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    label {
      font-size: 0.875rem;
      font-weight: 600;
      margin-top: 0.5rem;
    }
    .links {
      margin: 1rem 0 0;
      text-align: center;
      font-size: 0.875rem;
    }
    .links a {
      color: var(--p-primary-600);
    }
  `,
})
export class ForgotPasswordComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);

  readonly loading = signal(false);

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'auth').subscribe();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.auth.forgotPassword(this.form.controls.email.value).subscribe({
      next: () =>
        this.toast.success(
          translateInScope(this.transloco, 'auth', 'toast.forgotSent'),
          translateInScope(this.transloco, 'auth', 'forgot.success'),
        ),
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'auth', 'toast.forgotFailed'),
          err,
          translateInScope(this.transloco, 'auth', 'errors.forgotFailed'),
        ),
      complete: () => this.loading.set(false),
    });
  }
}

import { isPlatformBrowser } from '@angular/common';
import { Component, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { Password } from 'primeng/password';
import { Message } from 'primeng/message';
import { AuthService } from '../../../core/auth/auth.service';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { AuthCardComponent } from '../../../shared/auth-card/auth-card.component';
import { TvoToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslocoDirective,
    Button,
    Password,
    Message,
    AuthCardComponent,
  ],
  template: `
    <app-auth-card
      *transloco="let t; scope: 'auth'; prefix: 'auth'"
      [title]="t('reset.title')"
      [subtitle]="t('reset.subtitle')"
    >
      <!-- Page-level state (missing/invalid link), not a transient event. -->
      @if (error()) {
        <p-message severity="error" styleClass="w-full mb-3">{{ error()! }}</p-message>
      }
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
        <label for="password">{{ t('fields.newPassword') }}</label>
        <p-password
          inputId="password"
          formControlName="password"
          [toggleMask]="true"
          styleClass="w-full"
          inputStyleClass="w-full"
        />
        <p-button
          type="submit"
          [label]="t('reset.submit')"
          [loading]="loading()"
          [disabled]="!token()"
          styleClass="w-full"
        />
        <p class="links">
          <a routerLink="/login">{{ t('reset.back') }}</a>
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
    :host ::ng-deep .w-full,
    :host ::ng-deep .w-full .p-inputtext {
      width: 100%;
    }
  `,
})
export class ResetPasswordComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);

  readonly token = signal<string | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(10),
        Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/),
      ],
    ],
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    loadTranslocoScope(this.transloco, 'auth').subscribe(() => {
      const token = this.route.snapshot.queryParamMap.get('token');
      this.token.set(token);
      if (!token) {
        this.error.set(translateInScope(this.transloco, 'auth', 'reset.missingToken'));
      }
    });
  }

  submit(): void {
    const token = this.token();
    if (!token || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.auth.resetPassword(token, this.form.controls.password.value).subscribe({
      next: () =>
        this.toast.success(
          translateInScope(this.transloco, 'auth', 'toast.resetSuccess'),
          translateInScope(this.transloco, 'auth', 'reset.success'),
        ),
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'auth', 'toast.resetFailed'),
          err,
          translateInScope(this.transloco, 'auth', 'errors.resetFailed'),
        ),
      complete: () => this.loading.set(false),
    });
  }
}

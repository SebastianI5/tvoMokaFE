import { Component, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { AuthStore } from '../../../core/auth/auth.store';
import { AuthService } from '../../../core/auth/auth.service';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { AuthCardComponent } from '../../../shared/auth-card/auth-card.component';
import { TvoToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-login',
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
      [title]="t('login.title')"
      [subtitle]="t('login.subtitle')"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
        <label for="email">{{ t('fields.email') }}</label>
        <input pInputText id="email" type="email" formControlName="email" autocomplete="email" />

        <label for="password">{{ t('fields.password') }}</label>
        <input
          pInputText
          id="password"
          type="password"
          formControlName="password"
          autocomplete="current-password"
        />

        <p-button
          type="submit"
          [label]="t('login.submit')"
          [loading]="loading()"
          styleClass="w-full"
        />
        <p class="links">
          <a routerLink="/forgot-password">{{ t('login.forgot') }}</a>
          ·
          <a routerLink="/register">{{ t('login.register') }}</a>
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
export class LoginComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);

  readonly loading = signal(false);

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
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
    this.auth.login(this.form.getRawValue()).subscribe({
      // ROOT administers the platform, not a tenant, so it lands in the
      // platform area rather than a company dashboard it has no part in.
      next: () =>
        this.router.navigateByUrl(
          this.store.isRoot() ? '/platform/companies' : '/app/dashboard',
        ),
      error: (err: unknown) => {
        this.toast.error(
          translateInScope(this.transloco, 'auth', 'toast.loginFailed'),
          err,
          translateInScope(this.transloco, 'auth', 'errors.loginFailed'),
        );
        this.loading.set(false);
      },
      complete: () => this.loading.set(false),
    });
  }
}

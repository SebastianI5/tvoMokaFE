import { Component, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { AuthService } from '../../../core/auth/auth.service';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { AuthCardComponent } from '../../../shared/auth-card/auth-card.component';
import { TvoToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslocoDirective,
    Button,
    InputText,
    Password,
    AuthCardComponent,
  ],
  template: `
    <app-auth-card
      *transloco="let t; scope: 'auth'; prefix: 'auth'"
      [title]="t('register.title')"
      [subtitle]="t('register.subtitle')"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
        <label for="firstName">{{ t('fields.firstName') }}</label>
        <input pInputText id="firstName" formControlName="firstName" autocomplete="given-name" />

        <label for="lastName">{{ t('fields.lastName') }}</label>
        <input pInputText id="lastName" formControlName="lastName" autocomplete="family-name" />

        <label for="email">{{ t('fields.email') }}</label>
        <input pInputText id="email" type="email" formControlName="email" autocomplete="email" />

        <label for="password">{{ t('fields.password') }}</label>
        <p-password
          inputId="password"
          formControlName="password"
          [toggleMask]="true"
          styleClass="w-full"
          inputStyleClass="w-full"
        />
        <p class="hint">{{ t('register.passwordHint') }}</p>

        <p-button
          type="submit"
          [label]="t('register.submit')"
          [loading]="loading()"
          styleClass="w-full"
        />
        <p class="links">
          <a routerLink="/login">{{ t('register.login') }}</a>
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
    .hint {
      margin: 0;
      font-size: 0.8rem;
      color: var(--p-text-muted-color);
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
export class RegisterComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);

  readonly loading = signal(false);

  readonly form = this.fb.group({
    firstName: [''],
    lastName: [''],
    email: ['', [Validators.required, Validators.email]],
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
    loadTranslocoScope(this.transloco, 'auth').subscribe();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);

    const raw = this.form.getRawValue();
    this.auth
      .register({
        email: raw.email,
        password: raw.password,
        firstName: raw.firstName || undefined,
        lastName: raw.lastName || undefined,
      })
      .subscribe({
        next: () =>
          this.toast.success(
            translateInScope(this.transloco, 'auth', 'toast.registerSuccess'),
            translateInScope(this.transloco, 'auth', 'register.success'),
          ),
        error: (err: unknown) =>
          this.toast.error(
            translateInScope(this.transloco, 'auth', 'toast.registerFailed'),
            err,
            translateInScope(this.transloco, 'auth', 'errors.registerFailed'),
          ),
        complete: () => this.loading.set(false),
      });
  }
}

import { Component, input } from '@angular/core';

@Component({
  selector: 'app-auth-card',
  standalone: true,
  template: `
    <div class="auth-card">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">M</span>
        <span>tvoMOKA</span>
      </div>
      @if (title()) {
        <h1>{{ title() }}</h1>
      }
      @if (subtitle()) {
        <p class="subtitle">{{ subtitle() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    .auth-card {
      width: min(100%, 26rem);
      padding: 1.75rem 1.75rem 1.5rem;
      border-radius: 12px;
      border: 1px solid var(--p-surface-200);
      background: var(--p-surface-0);
      box-shadow: 0 16px 40px -20px rgba(16, 24, 40, 0.18);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 1.25rem;
      color: var(--p-surface-900);
      font-size: 0.875rem;
      font-weight: 700;
      letter-spacing: -0.03em;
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
    }
    h1 {
      margin: 0 0 0.35rem;
      font-size: 1.5rem;
      font-weight: 600;
      letter-spacing: -0.03em;
      line-height: 1.2;
    }
    .subtitle {
      margin: 0 0 1.35rem;
      color: var(--p-text-muted-color);
      font-size: 0.875rem;
      line-height: 1.5;
    }
  `,
})
export class AuthCardComponent {
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
}

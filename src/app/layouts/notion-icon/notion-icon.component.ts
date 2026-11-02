import { Component, input } from '@angular/core';

/** Maps stored PrimeIcon class names onto the sidebar stroke set. */
export function notionIconName(icon?: string | null): string {
  const value = icon ?? '';
  if (value.includes('home')) return 'home';
  if (value.includes('users')) return 'users';
  if (value.includes('shield')) return 'shield';
  if (value.includes('cog') || value.includes('setting')) return 'settings';
  if (value.includes('history') || value.includes('list')) return 'audit';
  if (value.includes('building')) return 'building';
  if (value.includes('server')) return 'server';
  if (value.includes('sign-out')) return 'logout';
  if (value.includes('user')) return 'user';
  if (value.includes('search')) return 'search';
  return 'page';
}

@Component({
  selector: 'app-notion-icon',
  standalone: true,
  host: {
    '[class.is-sm]': 'size() === "sm"',
  },
  template: `
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      @switch (name()) {
        @case ('search') {
          <circle cx="9" cy="9" r="5.25" />
          <path d="M13.15 13.15 16.75 16.75" />
        }
        @case ('home') {
          <path d="M3.75 9.1 10 3.75l6.25 5.35V16.2a.8.8 0 0 1-.8.8H4.55a.8.8 0 0 1-.8-.8Z" />
          <path d="M8.1 17v-4.1h3.8V17" />
        }
        @case ('users') {
          <circle cx="7.4" cy="7.3" r="2.15" />
          <path d="M3.6 15.4c.45-2.05 2.05-3.15 3.8-3.15s3.35 1.1 3.8 3.15" />
          <circle cx="13.15" cy="7.7" r="1.7" />
          <path d="M12.15 12.35c1.15-.15 2.25.35 2.85 1.55.35.7.5 1.4.5 2" />
        }
        @case ('user') {
          <circle cx="10" cy="7.1" r="2.35" />
          <path d="M4.7 16.15c.7-2.45 2.55-3.7 5.3-3.7s4.6 1.25 5.3 3.7" />
        }
        @case ('shield') {
          <path d="M10 3.15 15.6 5.15v4.55c0 3.15-2.2 5.35-5.6 6.85-3.4-1.5-5.6-3.7-5.6-6.85V5.15Z" />
        }
        @case ('settings') {
          <circle cx="10" cy="10" r="2.35" />
          <path d="M10 3.15v1.85M10 15v1.85M3.15 10h1.85M15 10h1.85M5.15 5.15l1.3 1.3M13.55 13.55l1.3 1.3M14.85 5.15l-1.3 1.3M6.45 13.55l-1.3 1.3" />
        }
        @case ('audit') {
          <circle cx="10" cy="10" r="6.2" />
          <path d="M10 6.4V10l2.6 1.7" />
        }
        @case ('building') {
          <path d="M3.6 16.6h12.8M5.1 16.6V6.35L10 4.05l4.9 2.3v10.25" />
          <path d="M8 8.4h1.15M10.85 8.4H12M8 11.15h1.15M10.85 11.15H12M9.05 16.6v-2.35h1.9V16.6" />
        }
        @case ('server') {
          <rect x="3.6" y="3.7" width="12.8" height="4.6" rx="1" />
          <rect x="3.6" y="11.7" width="12.8" height="4.6" rx="1" />
          <path d="M6.4 6h.01M6.4 14h.01" />
        }
        @case ('logout') {
          <path d="M8 4.7H5.4A1.4 1.4 0 0 0 4 6.1v7.8a1.4 1.4 0 0 0 1.4 1.4H8" />
          <path d="M10.2 10h6M13.6 7.4 16.4 10l-2.8 2.6" />
        }
        @case ('panel') {
          <rect x="3.4" y="3.8" width="13.2" height="12.4" rx="1.4" />
          <path d="M8.1 3.8v12.4" />
        }
        @default {
          <path d="M6 3.4h5.15L16 8.15v8.35a.9.9 0 0 1-.9.9H6a.9.9 0 0 1-.9-.9V4.3a.9.9 0 0 1 .9-.9z" />
          <path d="M11 3.5V8.2h4.9" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 20px;
      height: 20px;
      flex: 0 0 20px;
      align-items: center;
      justify-content: center;
      color: currentColor;
    }
    :host.is-sm {
      width: 14px;
      height: 14px;
      flex-basis: 14px;
    }
    svg {
      width: 18px;
      height: 18px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    :host.is-sm svg {
      width: 12px;
      height: 12px;
    }
  `,
})
export class NotionIconComponent {
  readonly name = input('page');
  readonly size = input<'md' | 'sm'>('md');
}

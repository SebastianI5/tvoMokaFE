import {
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { NotionIconComponent, notionIconName } from '../notion-icon/notion-icon.component';

export type FinderItem = {
  label: string;
  icon?: string | null;
  routerLink: string;
};

@Component({
  selector: 'app-page-finder',
  standalone: true,
  imports: [NotionIconComponent],
  template: `
    @if (open()) {
      <div class="finder-scrim" (click)="close()">
        <div
          class="finder"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="searchLabel()"
          (click)="$event.stopPropagation()"
        >
          <div class="finder-field">
            <app-notion-icon name="search" />
            <input
              #queryInput
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-controls="page-finder-list"
              [attr.aria-expanded]="true"
              [attr.aria-activedescendant]="activeId()"
              [attr.aria-label]="searchLabel()"
              [placeholder]="placeholder()"
              [value]="query()"
              (input)="onQuery($event)"
            />
          </div>
          <div id="page-finder-list" class="finder-list" role="listbox">
            @if (results().length === 0) {
              <p class="finder-empty">{{ emptyLabel() }}</p>
            } @else {
              @for (item of results(); track item.routerLink; let i = $index) {
                <button
                  type="button"
                  class="finder-row"
                  role="option"
                  [id]="'finder-opt-' + i"
                  [attr.aria-selected]="i === active()"
                  [class.is-active]="i === active()"
                  (mouseenter)="active.set(i)"
                  (click)="pick(item)"
                >
                  <app-notion-icon [name]="iconName(item.icon)" />
                  <span>{{ item.label }}</span>
                </button>
              }
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .finder-scrim {
      position: fixed;
      inset: 0;
      z-index: 80;
      display: flex;
      justify-content: center;
      padding: 14vh 16px 16px;
      background: rgba(15, 15, 15, 0.4);
    }
    .finder {
      width: min(680px, 100%);
      align-self: flex-start;
      overflow: hidden;
      border-radius: 12px;
      background: #fff;
      color: #37352f;
      box-shadow:
        0 0 0 1px rgba(15, 15, 15, 0.06),
        0 12px 36px rgba(15, 15, 15, 0.18);
    }
    .finder-field {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 52px;
      padding: 0 14px;
      border-bottom: 1px solid rgba(55, 53, 47, 0.09);
      color: #615e59;
    }
    .finder-field input {
      flex: 1;
      min-width: 0;
      border: 0;
      outline: 0;
      background: transparent;
      color: #37352f;
      font: inherit;
      font-size: 16px;
      line-height: 1.4;
    }
    .finder-field input::placeholder {
      color: #615e59;
    }
    .finder-list {
      display: flex;
      flex-direction: column;
      gap: 1px;
      max-height: min(360px, 46vh);
      margin: 0;
      padding: 6px;
      overflow: auto;
    }
    .finder-row {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-height: 32px;
      padding: 4px 8px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: #37352f;
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      text-align: left;
      cursor: pointer;
    }
    .finder-row.is-active {
      background: rgba(55, 53, 47, 0.08);
    }
    .finder-row:focus-visible {
      outline: 2px solid #a7c9f1;
      outline-offset: 1px;
    }
    .finder-empty {
      margin: 0;
      padding: 14px 10px 16px;
      color: #615e59;
      font-size: 14px;
    }
  `,
})
export class PageFinderComponent {
  private readonly router = inject(Router);
  private readonly queryInput = viewChild<ElementRef<HTMLInputElement>>('queryInput');

  readonly items = input<FinderItem[]>([]);
  readonly searchLabel = input('');
  readonly placeholder = input('');
  readonly emptyLabel = input('');
  readonly picked = output<void>();

  readonly open = signal(false);
  readonly query = signal('');
  readonly active = signal(0);
  readonly shortcut =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
      ? '⌘K'
      : 'Ctrl K';

  readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    const items = this.items();
    if (!q) return items;
    return items.filter((item) => item.label.toLowerCase().includes(q));
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      this.queryInput()?.nativeElement.focus();
    });
  }

  iconName(icon?: string | null): string {
    return notionIconName(icon);
  }

  activeId(): string | null {
    return this.results().length ? 'finder-opt-' + this.active() : null;
  }

  openFinder(): void {
    this.query.set('');
    this.active.set(0);
    this.open.set(true);
  }

  close(): void {
    this.open.set(false);
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(0);
  }

  pick(item: FinderItem | undefined): void {
    if (!item) return;
    this.open.set(false);
    this.picked.emit();
    void this.router.navigateByUrl(item.routerLink);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.open()) this.close();
      else this.openFinder();
      return;
    }
    if (!this.open()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    const count = this.results().length;
    if (!count) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.active.update((i) => (i + 1) % count);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.active.update((i) => (i - 1 + count) % count);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      this.pick(this.results()[this.active()]);
    }
  }
}

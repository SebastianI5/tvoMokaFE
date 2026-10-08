import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

export interface WorkspaceSnapshot {
  name: string;
  defaultLocale: string;
}

@Injectable({ providedIn: 'root' })
export class WorkspaceStore {
  private readonly platformId = inject(PLATFORM_ID);

  readonly name = signal('tvoMOKA');
  readonly locale = signal('en');
  readonly initial = computed(() => {
    const letter = this.name().trim().charAt(0);
    return (letter || 'M').toUpperCase();
  });

  apply(settings: WorkspaceSnapshot): void {
    const name = settings.name.trim() || 'tvoMOKA';
    this.name.set(name);
    this.locale.set(settings.defaultLocale);
    if (isPlatformBrowser(this.platformId)) {
      document.title = name;
    }
  }
}

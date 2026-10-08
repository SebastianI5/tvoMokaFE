import { Injectable, inject } from '@angular/core';
import { ConfirmationService } from 'primeng/api';

export interface TvoConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'danger' | 'neutral';
}

@Injectable({ providedIn: 'root' })
export class TvoConfirmService {
  private readonly confirmation = inject(ConfirmationService);

  ask(options: TvoConfirmOptions): Promise<boolean> {
    const tone = options.tone ?? 'neutral';

    return new Promise((resolve) => {
      let settled = false;
      const finish = (accepted: boolean) => {
        if (settled) return;
        settled = true;
        resolve(accepted);
      };

      this.confirmation.confirm({
        header: options.title,
        message: escapeHtml(options.message),
        icon: tone === 'danger' ? 'pi pi-exclamation-triangle' : 'pi pi-info-circle',
        acceptLabel: options.confirmLabel,
        rejectLabel: options.cancelLabel,
        defaultFocus: tone === 'danger' ? 'reject' : 'none',
        closeOnEscape: true,
        dismissableMask: true,
        closable: true,
        blockScroll: true,
        acceptButtonProps: {
          label: options.confirmLabel,
          severity: tone === 'danger' ? 'danger' : undefined,
        },
        rejectButtonProps: {
          label: options.cancelLabel,
          severity: 'secondary',
          outlined: true,
        },
        accept: () => finish(true),
        reject: () => finish(false),
      });
    });
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

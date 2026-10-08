import { Component, inject, OnInit } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { loadTranslocoScope } from '../../../core/i18n/transloco-scope';

@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [TranslocoDirective],
  template: `
    <article class="legal" *transloco="let t; scope: 'shell'; prefix: 'shell'">
      <h1>{{ t('legal.privacyTitle') }}</h1>
      <p>{{ t('legal.privacyBody') }}</p>
    </article>
  `,
  styles: `
    .legal {
      max-width: 42rem;
      line-height: 1.6;
    }
    h1 {
      margin-top: 0;
    }
  `,
})
export class PrivacyComponent implements OnInit {
  private readonly transloco = inject(TranslocoService);

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'shell').subscribe();
  }
}

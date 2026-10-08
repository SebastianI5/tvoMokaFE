import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';

@Component({
  selector: 'app-simple-page',
  standalone: true,
  template: `
    <section class="page">
      <h1>{{ title() }}</h1>
      @if (description()) {
        <p>{{ description() }}</p>
      }
    </section>
  `,
  styles: `
    .page h1 {
      margin: 0 0 0.5rem;
    }
    .page p {
      margin: 0;
      color: var(--p-text-muted-color);
    }
  `,
})
export class SimplePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  readonly title = signal('');
  readonly description = signal('');

  ngOnInit(): void {
    const data = this.route.snapshot.data;
    const scope = (data['i18nScope'] as string | undefined) ?? 'admin';
    const titleKey = data['titleKey'] as string | undefined;
    const descriptionKey = data['descriptionKey'] as string | undefined;

    loadTranslocoScope(this.transloco, scope).subscribe(() => {
      if (titleKey) {
        this.title.set(translateInScope(this.transloco, scope, titleKey));
      }
      if (descriptionKey) {
        this.description.set(translateInScope(this.transloco, scope, descriptionKey));
      }
    });
  }
}

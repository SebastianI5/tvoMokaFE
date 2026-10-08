import {
  Directive,
  Input,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
} from '@angular/core';
import { PermissionKey } from './permissions.catalog';
import { AuthStore } from './auth.store';

@Directive({
  selector: '[appHasPermission]',
  standalone: true,
})
export class HasPermissionDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly store = inject(AuthStore);

  private required: PermissionKey | PermissionKey[] = [];

  @Input({ required: true })
  set appHasPermission(value: PermissionKey | PermissionKey[]) {
    this.required = value;
  }

  constructor() {
    effect(() => {
      this.store.permissions();
      if (this.store.hasPermission(this.required)) {
        if (this.viewContainer.length === 0) {
          this.viewContainer.createEmbeddedView(this.templateRef);
        }
      } else {
        this.viewContainer.clear();
      }
    });
  }
}

import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { MenuItem } from 'primeng/api';
import { Button } from 'primeng/button';
import { Menu } from 'primeng/menu';
import { MultiSelect } from 'primeng/multiselect';
import { Popover } from 'primeng/popover';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { AdminApiService, PermissionDto, RoleDto } from '../../../core/admin/admin-api.service';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { TvoToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-roles-page',
  standalone: true,
  imports: [FormsModule, TranslocoDirective, TableModule, Tag, MultiSelect, Button, Popover, Menu],
  template: `
    <section class="page" *transloco="let t; scope: 'admin'; prefix: 'admin'">
      <header class="page-header">
        <h1>{{ t('roles.title') }}</h1>
        <p>{{ t('roles.description') }}</p>
      </header>

      <p-table [value]="roles()" [loading]="loading()" [rowHover]="true" dataKey="id">
        <ng-template #header>
          <tr>
            <th>{{ t('roles.code') }}</th>
            <th>{{ t('roles.name') }}</th>
            <th>{{ t('roles.system') }}</th>
            <th>{{ t('roles.permissions') }}</th>
            <th class="col-actions">{{ t('roles.actions') }}</th>
          </tr>
        </ng-template>
        <ng-template #body let-role>
          <tr>
            <td>{{ role.code }}</td>
            <td>{{ role.name }}</td>
            <td>
              <p-tag
                [value]="role.isSystem ? t('roles.yes') : t('roles.no')"
                [severity]="role.isSystem ? 'info' : 'secondary'"
              />
            </td>
            <td>{{ t('roles.permissionCount', { count: permissionKeys(role).length }) }}</td>
            <td class="col-actions">
              @if (isEditable(role)) {
                <p-button
                  icon="pi pi-ellipsis-v"
                  [rounded]="true"
                  [text]="true"
                  severity="secondary"
                  (onClick)="openActions($event, role, actions, t)"
                  [ariaLabel]="t('roles.actions')"
                />
              } @else {
                <span class="muted">{{ t('roles.locked') }}</span>
              }
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr>
            <td colspan="5">{{ t('roles.empty') }}</td>
          </tr>
        </ng-template>
      </p-table>

      <p-popover #actions appendTo="body" styleClass="row-actions">
        @if (actionRole(); as role) {
          <div class="popover-field">
            <label for="role-permissions">{{ t('roles.permissions') }}</label>
            <p-multiselect
              inputId="role-permissions"
              [options]="permissionOptions()"
              [(ngModel)]="permDraft[role.id]"
              [ngModelOptions]="{ standalone: true }"
              optionLabel="label"
              optionValue="value"
              [placeholder]="t('roles.selectPermissions')"
              display="chip"
            />
          </div>
          <p-menu [model]="actionItems()" />
        }
      </p-popover>
    </section>
  `,
  styles: `
    .page-header {
      margin-bottom: 1.25rem;
    }
    .page-header h1 {
      margin: 0 0 0.35rem;
    }
    .page-header p {
      margin: 0;
      color: var(--p-text-muted-color);
    }
    .col-actions {
      width: 4.5rem;
      text-align: end;
    }
    .muted {
      color: var(--p-text-muted-color);
      font-size: 0.875rem;
    }
  `,
})
export class RolesPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);

  readonly roles = signal<RoleDto[]>([]);
  readonly permissionOptions = signal<Array<{ label: string; value: string }>>([]);
  readonly loading = signal(false);
  readonly actionRole = signal<RoleDto | null>(null);
  readonly actionItems = signal<MenuItem[]>([]);
  permDraft: Record<string, string[]> = {};
  private actionsPanel: Popover | null = null;

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'admin').subscribe(() => this.load());
  }

  permissionKeys(role: RoleDto): string[] {
    return (role.rolePermissions ?? []).map((rp) => rp.permission.key);
  }

  isEditable(role: RoleDto): boolean {
    return role.code !== 'OWNER';
  }

  openActions(event: Event, role: RoleDto, panel: Popover, t: (key: string) => string): void {
    this.actionsPanel = panel;
    this.actionRole.set(role);
    this.actionItems.set([
      {
        label: t('roles.save'),
        icon: 'pi pi-save',
        command: () => this.save(role, t),
      },
    ]);
    panel.toggle(event);
  }

  // `t` is supplied by the template's transloco context; unused since the
  // messages moved into the service layer.
  save(role: RoleDto, _t: (key: string) => string): void {
    const keys = this.permDraft[role.id] ?? [];
    this.api.setRolePermissions(role.id, keys).subscribe({
      next: (updated) => {
        if (!updated) return;
        this.roles.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
        this.permDraft[updated.id] = this.permissionKeys(updated);
        this.actionsPanel?.hide();
        this.toast.success(translateInScope(this.transloco, 'admin', 'toast.permissionsSaved'));
      },
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'admin', 'toast.permissionsSaveFailed'),
          err,
          translateInScope(this.transloco, 'admin', 'roles.saveError'),
        ),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api.listRoles().subscribe({
      next: (roles) => {
        this.roles.set(roles);
        for (const role of roles) {
          this.permDraft[role.id] = this.permissionKeys(role);
        }
      },
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'admin', 'toast.loadFailed'),
          err,
          translateInScope(this.transloco, 'admin', 'roles.loadError'),
        ),
      complete: () => this.loading.set(false),
    });
    this.api.listPermissions().subscribe({
      next: (perms: PermissionDto[]) =>
        this.permissionOptions.set(perms.map((p) => ({ label: p.key, value: p.key }))),
    });
  }
}

import { Injectable, computed, signal } from '@angular/core';
import { PermissionKey, ROOT_ROLE } from './permissions.catalog';
import { AuthUser } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly userSignal = signal<AuthUser | null>(null);
  private readonly bootstrappedSignal = signal(false);

  readonly user = this.userSignal.asReadonly();
  readonly bootstrapped = this.bootstrappedSignal.asReadonly();
  readonly permissions = computed(() => this.userSignal()?.permissions ?? []);
  readonly isAuthenticated = computed(() => this.userSignal() !== null);
  readonly roles = computed(() => this.userSignal()?.roles ?? []);
  /** Drives where login lands and who may open the platform area. */
  readonly isRoot = computed(() => this.roles().includes(ROOT_ROLE));

  setUser(user: AuthUser | null): void {
    this.userSignal.set(user);
  }

  markBootstrapped(): void {
    this.bootstrappedSignal.set(true);
  }

  clear(): void {
    this.userSignal.set(null);
  }

  hasPermission(required: PermissionKey | PermissionKey[]): boolean {
    const owned = new Set(this.permissions());
    const keys = Array.isArray(required) ? required : [required];
    return keys.every((key) => owned.has(key));
  }
}

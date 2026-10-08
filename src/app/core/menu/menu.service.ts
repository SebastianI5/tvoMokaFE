import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { API_URL } from '../api/api.config';
import { MenuTreeNode } from './menu.models';

@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  private readonly treeSignal = signal<MenuTreeNode[] | null>(null);
  readonly tree = this.treeSignal.asReadonly();

  getMyMenu(force = false): Observable<MenuTreeNode[]> {
    const cached = this.treeSignal();
    if (!force && cached !== null) {
      return of(cached);
    }

    return this.http.get<MenuTreeNode[]>(`${this.apiUrl}/menus/me`).pipe(
      tap((tree) => this.treeSignal.set(tree)),
      catchError(() => {
        this.treeSignal.set(null);
        return of([]);
      }),
    );
  }

  clear(): void {
    this.treeSignal.set(null);
  }
}

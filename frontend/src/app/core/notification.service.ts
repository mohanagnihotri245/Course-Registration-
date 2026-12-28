import { Injectable, signal } from '@angular/core';

export interface Notification {
  kind: 'success' | 'error';
  text: string;
}

const VISIBLE_MS = 6000;

/** Holds the one message shown at the bottom of the screen. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly current = signal<Notification | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  success(text: string): void {
    this.show({ kind: 'success', text });
  }

  error(text: string): void {
    this.show({ kind: 'error', text });
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }

  private show(notification: Notification): void {
    clearTimeout(this.timer);
    this.current.set(notification);
    this.timer = setTimeout(() => this.current.set(null), VISIBLE_MS);
  }
}

import { ChangeDetectionStrategy, Component, Injectable, Pipe, PipeTransform, input, signal } from '@angular/core';

/** 450 -> "R4.50" */
@Pipe({ name: 'rand' })
export class RandPipe implements PipeTransform {
  transform(cents: number | null | undefined): string {
    return 'R' + ((cents ?? 0) / 100).toFixed(2);
  }
}

export interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'info' | 'error';
}

/** Small messages that slide up from the bottom of the screen. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private next = 0;

  show(text: string, kind: Toast['kind'] = 'ok'): void {
    const id = this.next++;
    this.toasts.update((list) => [...list, { id, text, kind }]);
    setTimeout(() => this.toasts.update((list) => list.filter((t) => t.id !== id)), 3200);
  }
}

const ICONS: Record<string, string> = {
  bag: 'M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4',
  close: 'M6 6l12 12M18 6 6 18',
  menu: 'M4 7h16M4 12h16M4 17h10',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  back: 'M19 12H5m6-6-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'm5 12 4 4 10-10',
  truck: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  leaf: 'M5 19c0-8 6-14 15-14 0 9-6 15-14 15M5 19l7-7',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  trash: 'M5 7h14M10 7V5h4v2m-7 0 1 12h8l1-12',
  edit: 'M4 20h4L19 9l-4-4L4 16v4Z',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4V8Zm0 0 8 4 8-4M12 12v8',
  logout: 'M15 12H4m4-4-4 4 4 4M14 5h5v14h-5',
  filter: 'M4 6h16M7 12h10M10 18h4',
  download: 'M12 4v11m-5-5 5 5 5-5M5 20h14',
};

/** Simple line icons. */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', style: 'display:inline-flex' },
  template: `
    <svg viewBox="0 0 24 24" [attr.width]="size()" [attr.height]="size()" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path [attr.d]="path()" [attr.fill]="filled() ? 'currentColor' : 'none'" />
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(22);
  readonly filled = input(false);
  protected path = () => ICONS[this.name()] ?? '';
}

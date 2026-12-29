import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { GarmentKind } from '../core/models';

let nextId = 0;

/** Lightens (amount > 0) or darkens (amount < 0) a hex colour. */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const mix = (c: number) => {
    const target = amount > 0 ? 255 : 0;
    return Math.round(c + (target - c) * Math.abs(amount));
  };
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

/** A soft background tint that matches a garment colour. */
export function tint(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const base = [0xf1, 0xea, 0xdf];
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(base[i] * 0.82 + v * 0.18));
  return '#' + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1);
}

function isLight(hex: string): boolean {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

/**
 * A drawn garment. Every product picture in the shop is one of these, coloured live,
 * so picking a colour on the product page recolours the drawing straight away.
 */
@Component({
  selector: 'app-garment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'garment', '[attr.role]': '"img"', '[attr.aria-label]': 'label()' },
  styles: `
    :host { display: block; width: 100%; height: 100%; }
    svg { width: 100%; height: 100%; overflow: visible; }
    .art { transition: fill 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
  `,
  template: `
    <svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient [attr.id]="id + 'light'" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity="0.22" />
          <stop offset="0.45" stop-color="#fff" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity="0.2" />
        </linearGradient>
        <radialGradient [attr.id]="id + 'shadow'">
          <stop offset="0" stop-color="#000" stop-opacity="0.22" />
          <stop offset="1" stop-color="#000" stop-opacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="100" cy="226" rx="78" ry="9" [attr.fill]="'url(#' + id + 'shadow)'" />

      <g [attr.stroke]="edge()" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round">
        @switch (kind()) {
          @case ('tee') {
            <path class="art" [attr.fill]="colour()" d="M70 40 Q100 58 130 40 L166 56 L186 98 L156 112 L150 96 L150 204 Q100 212 50 204 L50 96 L44 112 L14 98 L34 56 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M70 40 Q100 58 130 40 L166 56 L186 98 L156 112 L150 96 L150 204 Q100 212 50 204 L50 96 L44 112 L14 98 L34 56 Z" />
            <path class="art" [attr.fill]="dark()" d="M70 40 Q100 58 130 40 L126 38 Q100 52 74 38 Z" />
            <path fill="none" [attr.stroke]="stitch()" stroke-dasharray="3 3" d="M54 200 Q100 207 146 200 M18 94 L44 106 M182 94 L156 106" />
            <path fill="none" [attr.stroke]="dark()" stroke-opacity="0.5" d="M50 96 L50 150 M150 96 L150 150" />
          }
          @case ('hoodie') {
            <path class="art" [attr.fill]="colour()" d="M64 48 L136 48 L170 64 L190 162 L164 168 L152 108 L152 206 Q100 214 48 206 L48 108 L36 168 L10 162 L30 64 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M64 48 L136 48 L170 64 L190 162 L164 168 L152 108 L152 206 Q100 214 48 206 L48 108 L36 168 L10 162 L30 64 Z" />
            <path class="art" [attr.fill]="colour()" d="M62 50 Q62 16 100 14 Q138 16 138 50 Q120 70 100 70 Q80 70 62 50 Z" />
            <path class="art" [attr.fill]="dark()" d="M74 48 Q76 28 100 26 Q124 28 126 48 Q114 60 100 60 Q86 60 74 48 Z" />
            <path class="art" [attr.fill]="mid()" d="M68 150 L132 150 L140 184 L60 184 Z" />
            <path fill="none" [attr.stroke]="stitch()" stroke-width="2" d="M92 64 L90 104 M108 64 L110 104" />
            <circle [attr.fill]="stitch()" stroke="none" cx="90" cy="106" r="2.5" />
            <circle [attr.fill]="stitch()" stroke="none" cx="110" cy="106" r="2.5" />
            <path class="art" [attr.fill]="dark()" d="M48 196 L152 196 L152 206 Q100 214 48 206 Z M10 162 L36 168 L37 158 L12 152 Z M190 162 L164 168 L163 158 L188 152 Z" />
          }
          @case ('jacket') {
            <path class="art" [attr.fill]="colour()" d="M66 40 L134 40 L170 58 L190 166 L164 172 L152 104 L154 208 L46 208 L48 104 L36 172 L10 166 L30 58 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M66 40 L134 40 L170 58 L190 166 L164 172 L152 104 L154 208 L46 208 L48 104 L36 172 L10 166 L30 58 Z" />
            <path class="art" [attr.fill]="dark()" d="M66 40 L100 78 L84 92 L58 50 Z M134 40 L100 78 L116 92 L142 50 Z" />
            <path fill="none" [attr.stroke]="dark()" stroke-width="2" d="M100 78 L100 208" />
            <circle [attr.fill]="stitch()" stroke="none" cx="106" cy="110" r="3" />
            <circle [attr.fill]="stitch()" stroke="none" cx="106" cy="140" r="3" />
            <circle [attr.fill]="stitch()" stroke="none" cx="106" cy="170" r="3" />
            <rect class="art" [attr.fill]="mid()" x="60" y="150" width="30" height="32" rx="4" />
            <rect class="art" [attr.fill]="mid()" x="116" y="150" width="30" height="32" rx="4" />
            <rect class="art" [attr.fill]="mid()" x="116" y="100" width="24" height="20" rx="3" />
            <path fill="none" [attr.stroke]="stitch()" stroke-dasharray="3 3" d="M50 200 L150 200 M14 156 L36 162 M186 156 L164 162" />
          }
          @case ('dress') {
            <path class="art" [attr.fill]="colour()" d="M76 32 L124 32 L130 84 Q170 180 180 214 Q100 228 20 214 Q30 180 70 84 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M76 32 L124 32 L130 84 Q170 180 180 214 Q100 228 20 214 Q30 180 70 84 Z" />
            <path fill="none" [attr.stroke]="edge()" stroke-width="2" d="M80 32 L76 10 M120 32 L124 10" />
            <path class="art" [attr.fill]="dark()" d="M70 80 L130 80 L132 92 L68 92 Z" />
            <path fill="none" [attr.stroke]="dark()" stroke-opacity="0.45" d="M84 96 Q76 160 60 216 M100 96 L100 222 M116 96 Q124 160 140 216" />
            <path class="art" [attr.fill]="dark()" d="M76 32 Q100 46 124 32 L122 40 Q100 52 78 40 Z" />
          }
          @case ('trousers') {
            <path class="art" [attr.fill]="colour()" d="M56 26 L144 26 L158 222 L114 222 L100 98 L86 222 L42 222 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M56 26 L144 26 L158 222 L114 222 L100 98 L86 222 L42 222 Z" />
            <path class="art" [attr.fill]="dark()" d="M56 26 L144 26 L145 40 L55 40 Z" />
            <path fill="none" [attr.stroke]="dark()" stroke-width="1.6" d="M100 40 L100 88 M66 46 Q72 60 84 62 M134 46 Q128 60 116 62" />
            <path fill="none" [attr.stroke]="stitch()" stroke-opacity="0.6" d="M68 70 L62 216 M132 70 L138 216" />
            <rect [attr.fill]="mid()" x="66" y="26" width="6" height="14" stroke="none" />
            <rect [attr.fill]="mid()" x="128" y="26" width="6" height="14" stroke="none" />
          }
          @case ('shorts') {
            <path class="art" [attr.fill]="colour()" d="M52 62 L148 62 L162 164 L112 170 L100 112 L88 170 L38 164 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M52 62 L148 62 L162 164 L112 170 L100 112 L88 170 L38 164 Z" />
            <path class="art" [attr.fill]="dark()" d="M52 62 L148 62 L149 78 L51 78 Z" />
            <path fill="none" [attr.stroke]="stitch()" stroke-width="2" d="M94 78 Q92 96 86 104 M106 78 Q108 96 114 104" />
            <path fill="none" [attr.stroke]="stitch()" stroke-dasharray="3 3" d="M41 154 L88 160 M159 154 L112 160" />
            <path fill="none" [attr.stroke]="dark()" stroke-opacity="0.5" d="M62 84 Q70 98 84 98 M138 84 Q130 98 116 98" />
          }
          @case ('skirt') {
            <path class="art" [attr.fill]="colour()" d="M64 58 L136 58 L172 196 Q100 212 28 196 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M64 58 L136 58 L172 196 Q100 212 28 196 Z" />
            <path class="art" [attr.fill]="dark()" d="M64 58 L136 58 L138 72 L62 72 Z" />
            <path fill="none" [attr.stroke]="dark()" stroke-opacity="0.45" d="M76 72 L48 200 M88 72 L74 204 M100 72 L100 206 M112 72 L126 204 M124 72 L152 200" />
          }
          @case ('cap') {
            <path class="art" [attr.fill]="colour()" d="M38 146 Q38 62 100 60 Q162 62 162 146 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M38 146 Q38 62 100 60 Q162 62 162 146 Z" />
            <path class="art" [attr.fill]="dark()" d="M38 146 Q20 150 12 166 Q64 178 116 160 L162 146 Z" />
            <path fill="none" [attr.stroke]="dark()" stroke-opacity="0.55" d="M100 60 L100 146 M100 60 Q66 80 62 146 M100 60 Q134 80 138 146" />
            <path fill="none" [attr.stroke]="stitch()" stroke-dasharray="3 3" d="M22 160 Q64 170 112 156" />
            <circle class="art" [attr.fill]="dark()" cx="100" cy="60" r="6" />
          }
          @case ('beanie') {
            <circle class="art" [attr.fill]="mid()" cx="100" cy="46" r="20" />
            <path class="art" [attr.fill]="colour()" d="M42 150 Q42 62 100 58 Q158 62 158 150 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M42 150 Q42 62 100 58 Q158 62 158 150 Z" />
            <path fill="none" [attr.stroke]="dark()" stroke-opacity="0.4" d="M60 140 Q60 90 80 70 M80 144 Q80 90 92 62 M100 146 L100 58 M120 144 Q120 90 108 62 M140 140 Q140 90 120 70" />
            <rect class="art" [attr.fill]="dark()" x="34" y="136" width="132" height="46" rx="14" />
            <path fill="none" [attr.stroke]="colour()" stroke-opacity="0.55" stroke-width="2" d="M50 142 L50 176 M66 142 L66 176 M82 142 L82 176 M98 142 L98 176 M114 142 L114 176 M130 142 L130 176 M146 142 L146 176" />
          }
          @case ('sneaker') {
            <path class="art" [attr.fill]="colour()" d="M18 168 L22 118 Q42 116 62 98 L98 94 Q122 128 172 134 Q192 140 190 168 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M18 168 L22 118 Q42 116 62 98 L98 94 Q122 128 172 134 Q192 140 190 168 Z" />
            <rect class="art" fill="#f4efe4" x="12" y="164" width="184" height="22" rx="11" />
            <path fill="none" [attr.stroke]="edge()" stroke-opacity="0.5" d="M14 176 L194 176" />
            <path class="art" [attr.fill]="dark()" d="M58 150 Q100 136 150 152 L148 160 Q100 146 60 158 Z" />
            <path class="art" [attr.fill]="dark()" d="M22 118 Q42 116 62 98 L56 96 Q38 110 22 112 Z" />
            <path fill="none" [attr.stroke]="stitch()" stroke-width="2.4" d="M66 110 L86 104 M72 118 L94 111 M80 126 L102 118 M88 134 L110 126" />
          }
          @case ('socks') {
            <path class="art" [attr.fill]="colour()" d="M70 18 L122 18 L122 148 Q122 168 142 174 L162 180 Q184 188 176 210 Q168 226 140 220 L88 204 Q64 196 68 168 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M70 18 L122 18 L122 148 Q122 168 142 174 L162 180 Q184 188 176 210 Q168 226 140 220 L88 204 Q64 196 68 168 Z" />
            <rect class="art" [attr.fill]="dark()" x="70" y="18" width="52" height="16" />
            <rect class="art" fill="#b4532e" x="70" y="42" width="52" height="6" />
            <rect class="art" fill="#b4532e" x="70" y="54" width="52" height="6" />
            <path class="art" [attr.fill]="dark()" d="M162 180 Q184 188 176 210 Q168 226 140 220 L146 196 Z" />
            <path fill="none" [attr.stroke]="dark()" stroke-opacity="0.35" d="M80 66 L80 170 M92 66 L92 176 M104 66 L104 176 M114 66 L114 160" />
          }
          @case ('tote') {
            <path fill="none" [attr.stroke]="dark()" stroke-width="8" d="M72 96 Q72 34 100 34 Q128 34 128 96" />
            <path class="art" [attr.fill]="colour()" d="M42 92 L158 92 L166 216 L34 216 Z" />
            <path [attr.fill]="'url(#' + id + 'light)'" stroke="none" d="M42 92 L158 92 L166 216 L34 216 Z" />
            <path fill="none" [attr.stroke]="stitch()" stroke-dasharray="3 3" d="M46 102 L154 102" />
            <path class="art" [attr.fill]="dark()" d="M70 92 L78 92 L78 118 L70 118 Z M122 92 L130 92 L130 118 L122 118 Z" />
            <text x="100" y="168" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="22" [attr.fill]="stitch()" stroke="none">mzansi</text>
          }
        }
      </g>
    </svg>
  `,
})
export class Garment {
  readonly kind = input.required<GarmentKind>();
  readonly colour = input<string>('#d8c8ac');
  readonly label = input<string>('');

  protected readonly id = 'g' + nextId++;
  protected readonly dark = computed(() => shade(this.colour(), -0.22));
  protected readonly mid = computed(() => shade(this.colour(), isLight(this.colour()) ? -0.08 : 0.1));
  protected readonly edge = computed(() => shade(this.colour(), -0.4));
  protected readonly stitch = computed(() => (isLight(this.colour()) ? '#3a3631' : 'rgba(255,255,255,0.7)'));
}

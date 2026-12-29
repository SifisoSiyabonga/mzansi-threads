import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, friendlyAuthError } from '../core/auth.service';
import { ToastService } from '../shared/ui';

type Mode = 'login' | 'register' | 'reset';

@Component({
  selector: 'app-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="wrap">
      <div class="side" aria-hidden="true">
        <img class="side-photo" src="/photos/white-tiered-dress-2.jpg" alt="" />
        <p class="side-quote">“Dress well.<br /><em>Spend less.</em>”</p>
      </div>

      <div class="panel">
        <div class="form-box rise">
          @if (mode() !== 'reset') {
            <div class="tabs" role="tablist">
              <button type="button" role="tab" [class.on]="mode() === 'login'" [attr.aria-selected]="mode() === 'login'" (click)="switch('login')">Sign in</button>
              <button type="button" role="tab" [class.on]="mode() === 'register'" [attr.aria-selected]="mode() === 'register'" (click)="switch('register')">Create account</button>
            </div>
          }

          <h1>{{ title() }}</h1>
          <p class="muted sub">{{ subtitle() }}</p>

          <form #f="ngForm" (ngSubmit)="submit(f.valid)" novalidate>
            @if (mode() === 'register') {
              <div class="field">
                <label for="name">Full name</label>
                <input id="name" name="name" class="input" [(ngModel)]="name" required maxlength="80" autocomplete="name" />
              </div>
            }
            <div class="field">
              <label for="email">Email</label>
              <input id="email" name="email" type="email" class="input" [(ngModel)]="email" required email autocomplete="email" />
            </div>
            @if (mode() === 'register') {
              <label class="owner">
                <input type="checkbox" name="isOwner" [(ngModel)]="isOwner" />
                <span>I'm the shop owner (admin)</span>
              </label>
              @if (isOwner) {
                <div class="field">
                  <label for="adminCode">Admin code</label>
                  <input id="adminCode" name="adminCode" class="input" type="password" [(ngModel)]="adminCode" required autocomplete="off" />
                  <small class="muted">Only the shop owner has this code.</small>
                </div>
              }
            }
            @if (mode() !== 'reset') {
              <div class="field">
                <div class="label-row">
                  <label for="password">Password</label>
                  @if (mode() === 'login') { <button type="button" class="link" (click)="switch('reset')">Forgot password?</button> }
                </div>
                <div class="pw">
                  <input id="password" name="password" class="input" [type]="showPw() ? 'text' : 'password'" [(ngModel)]="password"
                         required minlength="6" [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" />
                  <button type="button" class="show" (click)="showPw.set(!showPw())">{{ showPw() ? 'Hide' : 'Show' }}</button>
                </div>
                @if (mode() === 'register') { <small class="muted">At least 6 characters.</small> }
              </div>
            }

            @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
            @if (info()) { <p class="alert ok" role="status">{{ info() }}</p> }

            <button class="btn btn-block" [class.btn-clay]="mode() === 'register'" type="submit" [disabled]="busy()">
              {{ busy() ? 'Please wait…' : buttonText() }}
            </button>
          </form>

          @if (mode() === 'reset') {
            <button type="button" class="link back" (click)="switch('login')">← Back to sign in</button>
          }
          <p class="fine muted">This is a demo shop for a portfolio. Use any email you like; no money is ever taken.
            <a routerLink="/help" fragment="about">About this project</a></p>
        </div>
      </div>
    </section>
  `,
  styles: `
    .wrap { display: grid; grid-template-columns: 1fr 1fr; min-height: calc(100vh - var(--header-h) - 36px); }
    .side { position: relative; overflow: hidden; background: var(--cream); }
    .side-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 20%; }
    .side::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, rgba(28, 26, 23, 0.6), transparent 45%); }
    .side-quote { position: absolute; z-index: 1; left: 8%; bottom: 8%; font-family: var(--font-display); font-size: clamp(34px, 4vw, 54px); line-height: 1.02; color: var(--white); }
    .side-quote em { color: #f0b89c; font-weight: 400; }
    .panel { display: grid; place-items: center; padding: 48px 24px; }
    .form-box { width: min(420px, 100%); display: grid; gap: 18px; }
    .tabs { display: grid; grid-template-columns: 1fr 1fr; padding: 4px; border-radius: 999px; background: var(--cream); }
    .tabs button { min-height: 42px; border: 0; border-radius: 999px; background: none; font-weight: 600; color: var(--muted); transition: all 0.25s var(--ease); }
    .tabs button.on { background: var(--white); color: var(--ink); box-shadow: var(--shadow-sm); }
    h1 { font-size: 44px; margin-top: 8px; }
    .sub { margin-top: -8px; }
    form { display: grid; gap: 16px; }
    .label-row { display: flex; justify-content: space-between; align-items: baseline; }
    .link { border: 0; background: none; padding: 0; font-size: 13px; color: var(--clay); text-decoration: underline; text-underline-offset: 3px; }
    .back { justify-self: start; font-size: 14px; }
    .pw { position: relative; }
    .pw .input { padding-right: 70px; }
    .show { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); border: 0; background: none; padding: 8px; font-size: 13px; font-weight: 600; color: var(--muted); }
    .owner { display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 500; cursor: pointer; }
    .owner input { width: 18px; height: 18px; accent-color: var(--clay); }
    .fine { font-size: 13px; }
    .fine a { text-decoration: underline; }
    @media (max-width: 860px) {
      .wrap { grid-template-columns: 1fr; }
      .side { display: none; }
    }
  `,
})
export class Account {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** ?next=/checkout brings people back after signing in; ?mode=register opens the sign-up tab. */
  readonly next = input<string>('');
  readonly modeParam = input<string>('', { alias: 'mode' });

  protected readonly modeChoice = signal<Mode | null>(null);
  protected readonly mode = computed<Mode>(() => this.modeChoice() ?? (this.modeParam() === 'register' ? 'register' : 'login'));
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly info = signal('');
  protected readonly showPw = signal(false);

  protected name = '';
  protected email = '';
  protected password = '';
  protected isOwner = false;
  protected adminCode = '';

  protected readonly title = computed(() => ({ login: 'Welcome back', register: 'Join Mzansi Threads', reset: 'Reset your password' })[this.mode()]);
  protected readonly subtitle = computed(() => ({
    login: 'Sign in to check out and track your orders.',
    register: 'Create an account to check out and keep track of your orders.',
    reset: 'Enter your email and we’ll send you a link to choose a new password.',
  })[this.mode()]);
  protected readonly buttonText = computed(() => ({ login: 'Sign in', register: 'Create account', reset: 'Send reset link' })[this.mode()]);

  protected switch(mode: Mode) {
    this.modeChoice.set(mode);
    this.error.set('');
    this.info.set('');
  }

  protected async submit(valid: boolean | null) {
    this.error.set('');
    this.info.set('');
    if (!valid) {
      this.error.set(this.mode() === 'register' && this.password.length < 6
        ? 'Please fill in every field. Your password needs at least 6 characters.'
        : 'Please fill in every field with a valid email address.');
      return;
    }
    this.busy.set(true);
    try {
      if (this.mode() === 'reset') {
        await this.auth.resetPassword(this.email);
        this.info.set('If that email has an account, a reset link is on its way. Check your inbox and spam folder.');
        return;
      }
      if (this.mode() === 'register') {
        await this.auth.register(this.name, this.email, this.password, this.isOwner ? this.adminCode : '');
        this.toast.show(`Welcome to Mzansi Threads, ${this.name.split(' ')[0]}!`);
      } else {
        await this.auth.login(this.email, this.password);
        this.toast.show(`Welcome back${this.auth.firstName() ? ', ' + this.auth.firstName() : ''}!`);
      }
      const next = this.next();
      this.router.navigateByUrl(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
    } catch (err) {
      // Asking for a reset link for an unknown email isn't an error worth showing.
      if (this.mode() === 'reset' && (err as { code?: string }).code === 'auth/user-not-found') {
        this.info.set('If that email has an account, a reset link is on its way. Check your inbox and spam folder.');
      } else {
        this.error.set(friendlyAuthError(err));
      }
    } finally {
      this.busy.set(false);
    }
  }
}

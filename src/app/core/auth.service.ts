import { Injectable, computed, signal } from '@angular/core';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { Profile } from './models';

/** Turns Firebase's error codes into friendly sentences. */
export function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email and password don’t match. Please try again.';
    case 'auth/email-already-in-use':
      return 'There is already an account with this email. Try signing in.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Please use a password of at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'siya/wrong-admin-code':
      return 'That admin code is not right. Leave the box unticked to create a normal account.';
    case 'auth/network-request-failed':
      return 'No connection. Check your internet and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);
  readonly profile = signal<Profile | null>(null);
  /** False until Firebase knows whether someone is signed in on this device. */
  readonly ready = signal(false);

  readonly isAdmin = computed(() => this.profile()?.role === 'admin');
  readonly firstName = computed(() => (this.profile()?.name || this.user()?.displayName || '').split(' ')[0]);

  private readonly readyPromise: Promise<void>;

  constructor() {
    this.readyPromise = new Promise((resolve) => {
      onAuthStateChanged(auth, async (user) => {
        this.user.set(user);
        const profile = user ? await this.loadProfile(user) : null;
        // Just after sign-up the profile may not be saved yet; keep the one register() set.
        const keep = !profile && user && this.profile()?.email === user.email;
        if (this.user() === user && !keep) this.profile.set(profile);
        this.ready.set(true);
        resolve();
      });
    });
  }

  whenReady(): Promise<void> {
    return this.readyPromise;
  }

  private async loadProfile(user: User): Promise<Profile | null> {
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      return snap.exists() ? (snap.data() as Profile) : null;
    } catch {
      return null;
    }
  }

  /**
   * Creates an account. Customers need nothing extra. The shop owner ticks "admin" and types the
   * secret admin code; firestore.rules compare it with the code saved in config/staff, which
   * nobody can read from the website. A wrong code removes the half-made account again.
   */
  async register(name: string, email: string, password: string, adminCode = ''): Promise<void> {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    const profile: Profile = { name: name.trim(), email: cred.user.email ?? email.trim(), role: adminCode ? 'admin' : 'customer' };
    try {
      await setDoc(doc(db, 'users', cred.user.uid), {
        ...profile,
        ...(adminCode ? { staffCode: adminCode.trim() } : {}),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      await cred.user.delete().catch(() => {});
      if ((err as { code?: string }).code === 'permission-denied') {
        throw Object.assign(new Error('wrong admin code'), { code: 'siya/wrong-admin-code' });
      }
      throw err;
    }
    this.profile.set(profile);
  }

  async login(email: string, password: string): Promise<void> {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    this.profile.set(await this.loadProfile(cred.user));
  }

  resetPassword(email: string): Promise<void> {
    return sendPasswordResetEmail(auth, email.trim());
  }

  logout(): Promise<void> {
    return signOut(auth);
  }
}

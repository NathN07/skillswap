import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  linkWithPopup,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';

const env = import.meta.env;

const hasAllEnv = Boolean(
  env.VITE_FIREBASE_API_KEY &&
    env.VITE_FIREBASE_AUTH_DOMAIN &&
    env.VITE_FIREBASE_PROJECT_ID &&
    env.VITE_FIREBASE_STORAGE_BUCKET &&
    env.VITE_FIREBASE_MESSAGING_SENDER_ID &&
    env.VITE_FIREBASE_APP_ID
);

let app = null;
let auth = null;
let db = null;

if (hasAllEnv) {
  try {
    app = initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    });
    auth = getAuth(app);
    db = getFirestore(app);
  } catch {
    app = null;
    auth = null;
    db = null;
  }
}

export const isFirebaseConfigured = Boolean(app && auth && db);
export { app, auth, db };

export async function ensureAnonymousUser() {
  if (!auth) return { ok: false, error: 'Firebase not configured.' };
  try {
    if (auth.currentUser) {
      return { ok: true, user: auth.currentUser };
    }
    const cred = await signInAnonymously(auth);
    return { ok: true, user: cred.user };
  } catch (err) {
    return { ok: false, error: err?.message || 'Unable to start guest cloud session.' };
  }
}

export async function loadCloudState(uid) {
  if (!db || !uid) return { ok: false, error: 'Firestore unavailable.' };
  try {
    const ref = doc(db, 'states', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { ok: true, data: null };
    }
    return { ok: true, data: snap.data() };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to read cloud state.' };
  }
}

export async function saveCloudState(uid, state, savedAt = Date.now()) {
  if (!db || !uid) return { ok: false, error: 'Firestore unavailable.' };
  try {
    const ref = doc(db, 'states', uid);
    await setDoc(ref, {
      state,
      savedAt,
      schemaVersion: state.schemaVersion,
    });
    return { ok: true, savedAt };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to save cloud state.' };
  }
}

function mapAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/popup-blocked') {
    return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error during Google sign-in. Your data remains saved on this device.';
  }
  return err?.message || 'Google sign-in failed.';
}

export async function signInWithGoogleAccount() {
  if (!auth) {
    return { ok: false, error: 'Cloud sync is not configured in this environment.' };
  }
  const provider = new GoogleAuthProvider();
  try {
    if (auth.currentUser && auth.currentUser.isAnonymous) {
      try {
        const res = await linkWithPopup(auth.currentUser, provider);
        return { ok: true, user: res.user, switchedUser: false };
      } catch (linkErr) {
        if (linkErr?.code === 'auth/credential-already-in-use') {
          const credential = GoogleAuthProvider.credentialFromError(linkErr);
          if (!credential) {
            return { ok: false, error: 'Could not complete sign-in with existing Google account.' };
          }
          const res = await signInWithCredential(auth, credential);
          return { ok: true, user: res.user, switchedUser: true };
        }
        return { ok: false, error: mapAuthError(linkErr) };
      }
    }

    const res = await signInWithPopup(auth, provider);
    return { ok: true, user: res.user, switchedUser: true };
  } catch (err) {
    return { ok: false, error: mapAuthError(err) };
  }
}

export async function signOutToFreshAnon() {
  if (!auth) {
    return { ok: false, error: 'Cloud sync is not configured.' };
  }
  try {
    await signOut(auth);
    const cred = await signInAnonymously(auth);
    return { ok: true, user: cred.user };
  } catch (err) {
    return { ok: false, error: err?.message || 'Sign-out failed.' };
  }
}

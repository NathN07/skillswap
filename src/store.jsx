import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { load, save, clear } from './storage.js';
import { createSeedState, SCHEMA_VERSION } from './seed.js';
import {
  bookSlot as engineBookSlot,
  cancelBooking as engineCancelBooking,
  completeBooking as engineCompleteBooking,
  rateBooking as engineRateBooking,
  createOffer as engineCreateOffer,
  getBalance,
} from './engine.js';
import {
  auth,
  ensureAnonymousUser,
  isFirebaseConfigured,
  loadCloudState,
  saveCloudState,
  signInWithGoogleAccount,
  signOutToFreshAnon,
} from './firebase.js';

const SAVED_AT_KEY = 'skillswap_saved_at_v1';
const StoreContext = createContext(null);

export function resolveUserName(user) {
  if (!user) return 'Google user';
  const display = typeof user.displayName === 'string' ? user.displayName.trim() : '';
  if (display) return display;
  const email = typeof user.email === 'string' ? user.email.trim() : '';
  if (email && email.includes('@')) {
    const prefix = email.split('@')[0].trim();
    if (prefix) return prefix;
  }
  return 'Google user';
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'GU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function upsertSelfMember(baseState, user) {
  if (!user || user.isAnonymous) return baseState;
  const memberId = `u-${user.uid}`;
  const name = resolveUserName(user);
  const avatar = getInitials(name);
  const exists = baseState.members.some((m) => m.id === memberId);

  const nextMembers = exists
    ? baseState.members.map((m) =>
        m.id === memberId ? { ...m, name, avatar, isSelf: true } : m
      )
    : [{ id: memberId, name, avatar, isSelf: true }, ...baseState.members];

  return {
    ...baseState,
    activeMemberId: memberId,
    members: nextMembers,
  };
}

function isValidAppState(candidate) {
  return Boolean(
    candidate &&
      candidate.schemaVersion === SCHEMA_VERSION &&
      Array.isArray(candidate.members) &&
      candidate.members.length > 0 &&
      Array.isArray(candidate.offers) &&
      Array.isArray(candidate.bookings) &&
      Array.isArray(candidate.ledger)
  );
}

function getLocalSavedAt() {
  if (typeof localStorage === 'undefined') return 0;
  const raw = localStorage.getItem(SAVED_AT_KEY);
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
}

function setLocalSavedAt(ts) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SAVED_AT_KEY, String(ts));
  } catch {
    // ignore
  }
}

function initState() {
  const saved = load();
  if (isValidAppState(saved)) {
    return saved;
  }
  const seeded = createSeedState();
  save(seeded);
  setLocalSavedAt(Date.now());
  return seeded;
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(initState);
  const [toasts, setToasts] = useState([]);
  const [authUser, setAuthUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState(
    isFirebaseConfigured ? 'saving' : 'offline'
  );

  const stateRef = useRef(state);
  const uidRef = useRef(null);
  const debounceRef = useRef(null);
  const dirtyRef = useRef(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Save to localStorage immediately on every state change & debounce cloud write
  useEffect(() => {
    const nowTs = Date.now();
    save(state);
    setLocalSavedAt(nowTs);

    if (!isFirebaseConfigured || !uidRef.current || !hydratedRef.current) {
      return;
    }

    dirtyRef.current = true;
    setSyncStatus('saving');

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(async () => {
      const uid = uidRef.current;
      if (!uid) return;
      dirtyRef.current = false;
      const res = await saveCloudState(uid, stateRef.current, Date.now());
      setSyncStatus(res.ok ? 'saved' : 'offline');
    }, 600);
  }, [state]);

  // Flush pending cloud writes on visibilitychange / pagehide
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;

    function flushCloud() {
      if (!dirtyRef.current || !uidRef.current) return;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      dirtyRef.current = false;
      saveCloudState(uidRef.current, stateRef.current, Date.now()).then((res) => {
        setSyncStatus(res.ok ? 'saved' : 'offline');
      });
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        flushCloud();
      }
    }

    window.addEventListener('pagehide', flushCloud);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushCloud);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Startup Firebase auth & initial cloud reconciliation
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setSyncStatus('offline');
      return;
    }

    let cancelled = false;

    async function bootstrapCloud() {
      const authRes = await ensureAnonymousUser();
      if (cancelled) return;
      if (!authRes.ok || !authRes.user) {
        setSyncStatus('offline');
        return;
      }

      const user = authRes.user;
      uidRef.current = user.uid;
      setAuthUser({
        uid: user.uid,
        isAnonymous: user.isAnonymous,
        displayName: user.displayName || null,
        email: user.email || null,
      });

      const cloudRes = await loadCloudState(user.uid);
      if (cancelled) return;

      if (!cloudRes.ok) {
        if (!user.isAnonymous) {
          const withSelf = upsertSelfMember(stateRef.current, user);
          save(withSelf);
          setLocalSavedAt(Date.now());
          setState(withSelf);
        }
        hydratedRef.current = true;
        setSyncStatus('offline');
        return;
      }

      const cloudDoc = cloudRes.data;
      const localSavedAt = getLocalSavedAt();

      if (
        cloudDoc &&
        cloudDoc.schemaVersion === SCHEMA_VERSION &&
        isValidAppState(cloudDoc.state) &&
        typeof cloudDoc.savedAt === 'number' &&
        cloudDoc.savedAt > localSavedAt
      ) {
        const nextState = user.isAnonymous
          ? cloudDoc.state
          : upsertSelfMember(cloudDoc.state, user);
        hydratedRef.current = true;
        save(nextState);
        setLocalSavedAt(cloudDoc.savedAt);
        setState(nextState);
        if (!user.isAnonymous) {
          await saveCloudState(user.uid, nextState, Date.now());
        }
        setSyncStatus('saved');
      } else {
        const nextState = user.isAnonymous
          ? stateRef.current
          : upsertSelfMember(stateRef.current, user);
        if (!user.isAnonymous) {
          save(nextState);
          setLocalSavedAt(Date.now());
          setState(nextState);
        }
        const pushRes = await saveCloudState(user.uid, nextState, Date.now());
        if (cancelled) return;
        hydratedRef.current = true;
        setSyncStatus(pushRes.ok ? 'saved' : 'offline');
      }
    }

    bootstrapCloud();

    return () => {
      cancelled = true;
    };
  }, []);

  function pushToast(type, message) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }

  function dismissToast(id) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function setActiveMember(memberId) {
    const exists = state.members.some((m) => m.id === memberId);
    if (!exists) return;
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
  }

  function runAction(fn, successMessage) {
    const result = fn(state);
    if (result.ok) {
      setState(result.state);
      if (successMessage) {
        pushToast(
          'success',
          typeof successMessage === 'function' ? successMessage(result) : successMessage
        );
      }
    } else {
      pushToast('error', result.error);
    }
    return result;
  }

  function bookSlot(offerId, slotId) {
    return runAction(
      (s) => engineBookSlot(s, s.activeMemberId, offerId, slotId),
      (res) => `Booked session ${res.booking.id}.`
    );
  }

  function cancelBooking(bookingId) {
    return runAction(
      (s) => engineCancelBooking(s, s.activeMemberId, bookingId),
      (res) =>
        `Cancelled ${res.booking.id}. Refund: ${res.refundAmount} ${
          res.refundAmount === 1 ? 'credit' : 'credits'
        }.`
    );
  }

  function completeBooking(bookingId) {
    return runAction(
      (s) => engineCompleteBooking(s, s.activeMemberId, bookingId),
      (res) => `Marked ${res.booking.id} completed.`
    );
  }

  function rateBooking(bookingId, stars) {
    return runAction(
      (s) => engineRateBooking(s, s.activeMemberId, bookingId, stars),
      `Saved ${stars}-star rating.`
    );
  }

  function createOffer(form) {
    return runAction(
      (s) => engineCreateOffer(s, s.activeMemberId, form),
      (res) => `Published "${res.offer.title}".`
    );
  }

  async function resetDemo() {
    clear();
    let fresh = createSeedState();
    const currentUser = auth?.currentUser;
    if (currentUser && !currentUser.isAnonymous) {
      fresh = upsertSelfMember(fresh, currentUser);
    }
    const nowTs = Date.now();
    save(fresh);
    setLocalSavedAt(nowTs);
    setState(fresh);

    if (isFirebaseConfigured && uidRef.current) {
      setSyncStatus('saving');
      const res = await saveCloudState(uidRef.current, fresh, nowTs);
      setSyncStatus(res.ok ? 'saved' : 'offline');
    }
    pushToast('success', 'Demo data reset to initial timebank state.');
  }

  async function signInWithGoogle() {
    if (!isFirebaseConfigured) {
      pushToast('error', 'Cloud sync is not configured. Running in local-only mode.');
      return { ok: false };
    }
    const res = await signInWithGoogleAccount();
    if (!res.ok) {
      pushToast('error', res.error);
      return res;
    }

    const user = res.user;
    const resolvedName = resolveUserName(user);
    uidRef.current = user.uid;
    setAuthUser({
      uid: user.uid,
      isAnonymous: user.isAnonymous,
      displayName: user.displayName || null,
      email: user.email || null,
    });

    let baseState = stateRef.current;
    if (res.switchedUser) {
      setSyncStatus('saving');
      const cloudRes = await loadCloudState(user.uid);
      if (
        cloudRes.ok &&
        cloudRes.data &&
        cloudRes.data.schemaVersion === SCHEMA_VERSION &&
        isValidAppState(cloudRes.data.state)
      ) {
        baseState = cloudRes.data.state;
      }
    }

    const nextState = upsertSelfMember(baseState, user);
    const nowTs = Date.now();
    save(nextState);
    setLocalSavedAt(nowTs);
    setState(nextState);

    const pushRes = await saveCloudState(user.uid, nextState, nowTs);
    setSyncStatus(pushRes.ok ? 'saved' : 'offline');

    pushToast('success', `Signed in as ${resolvedName}.`);
    return { ok: true };
  }

  async function signOutGoogle() {
    if (!isFirebaseConfigured) return;
    const res = await signOutToFreshAnon();
    if (!res.ok) {
      pushToast('error', res.error);
      return;
    }
    const user = res.user;
    uidRef.current = user.uid;
    setAuthUser({
      uid: user.uid,
      isAnonymous: true,
      displayName: null,
      email: null,
    });

    const fresh = createSeedState();
    const nowTs = Date.now();
    save(fresh);
    setLocalSavedAt(nowTs);
    setState(fresh);

    const pushRes = await saveCloudState(user.uid, fresh, nowTs);
    setSyncStatus(pushRes.ok ? 'saved' : 'offline');
    pushToast('success', 'Signed out. Started a fresh guest session.');
  }

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const activeBalance = getBalance(state, activeMember.id);

  // Also expose current auth ref check cleanly
  const isGoogleSignedIn = Boolean(authUser && !authUser.isAnonymous && auth?.currentUser);

  const value = {
    state,
    activeMember,
    activeBalance,
    toasts,
    dismissToast,
    setActiveMember,
    bookSlot,
    cancelBooking,
    completeBooking,
    rateBooking,
    createOffer,
    resetDemo,
    authUser,
    isGoogleSignedIn,
    isFirebaseConfigured,
    syncStatus,
    signInWithGoogle,
    signOutGoogle,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}

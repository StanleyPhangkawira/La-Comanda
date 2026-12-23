import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  CourseId,
  getActiveCourseId,
  getShowJaRomaji,
  setShowJaRomaji,
  subscribeActiveCourse,
  useShowJaRomaji,
} from '../courses/activeCourse';
import { getUserCourseSwitchSeq, switchActiveCourse } from '../courses/courseBundles';
import { PlayerProgressState } from '../types/game';
import {
  getStorageKeyForCourse,
  getStorageKeySaveRevision,
  loadProgressState,
  saveProgressState,
  subscribeProgressSaved,
} from '../utils/progressStorage';
import { auth, googleProvider } from './firebaseClient';
import {
  completeRedirectSignIn,
  formatGoogleAuthError,
  signInWithGoogleSmart,
  signOutNativeGoogleIfPresent,
} from './nativeGoogleAuth';
import {
  clearCloudDocCache,
  ensureUserProfileDoc,
  loadAndReconcileCourseSave,
  pushCourseSaveToCloud,
  subscribeToCourseSave,
  updateUserPreferencesInCloud,
} from './cloudSyncService';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface CloudHydrationEvent {
  courseId: CourseId;
  state: PlayerProgressState;
  revision: number;
}

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  syncStatus: CloudSyncStatus;
  syncError: string | null;
  lastHydration: CloudHydrationEvent | null;
  signInWithGoogle: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);
const CloudHydrationContext = createContext<CloudHydrationEvent | null>(null);

const CLOUD_SAVE_DEBOUNCE_MS = 2000;

export const FirebaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastHydration, setLastHydration] = useState<CloudHydrationEvent | null>(null);
  const [activeCourse, setActiveCourse] = useState<CourseId>(() => getActiveCourseId());
  const [showJaRomaji] = useShowJaRomaji();
  const [profileReadyUid, setProfileReadyUid] = useState<string | null>(null);

  const lastCloudFingerprintRef = useRef<Partial<Record<CourseId, string>>>({});
  const lastScheduledSaveRevRef = useRef<Partial<Record<CourseId, number>>>({});
  const pendingWritesRef = useRef<Partial<Record<CourseId, PlayerProgressState>>>({});
  const debounceTimerRef = useRef<number | null>(null);
  const syncingIndicatorTimerRef = useRef<number | null>(null);
  const hydrationRevRef = useRef(0);
  const userRef = useRef<User | null>(null);
  const profileReadyUidRef = useRef<string | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    profileReadyUidRef.current = profileReadyUid;
  }, [profileReadyUid]);

  useEffect(() => subscribeActiveCourse(setActiveCourse), []);

  useEffect(() => {
    if (!authReady || !user || profileReadyUid !== user.uid) return;
    void updateUserPreferencesInCloud(user.uid, { showJaRomaji }).catch(() => {});
  }, [authReady, user, profileReadyUid, showJaRomaji]);

  const emitHydration = useCallback((courseId: CourseId, state: PlayerProgressState) => {
    saveProgressState(state, courseId, { skipCloudNotify: true });
    hydrationRevRef.current += 1;
    setLastHydration({ courseId, state, revision: hydrationRevRef.current });
  }, []);

  const flushPendingWrites = useCallback(async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (syncingIndicatorTimerRef.current !== null) {
      window.clearTimeout(syncingIndicatorTimerRef.current);
      syncingIndicatorTimerRef.current = null;
    }
    const currentUser = userRef.current;
    if (!currentUser || profileReadyUidRef.current !== currentUser.uid) return;

    const entries = Object.entries(pendingWritesRef.current) as [CourseId, PlayerProgressState][];
    if (entries.length === 0) return;
    pendingWritesRef.current = {};

    setSyncStatus('syncing');
    setSyncError(null);
    try {
      for (const [cid, state] of entries) {
        const result = await pushCourseSaveToCloud(
          currentUser.uid,
          cid,
          state,
          lastCloudFingerprintRef.current[cid]
        );
        lastCloudFingerprintRef.current[cid] = result.fingerprint;
      }
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Cloud sync failed');
    }
  }, []);

  const scheduleCloudPush = useCallback(
    (state: PlayerProgressState, courseId: CourseId) => {
      const currentUser = userRef.current;
      if (!currentUser || profileReadyUidRef.current !== currentUser.uid) return;
      // O(1) monotonic revision check avoids synchronous sanitize+JSON.stringify inside 60fps gameplay
      const saveRev = getStorageKeySaveRevision(getStorageKeyForCourse(courseId));
      if (saveRev > 0 && lastScheduledSaveRevRef.current[courseId] === saveRev) return;
      lastScheduledSaveRevRef.current[courseId] = saveRev;

      pendingWritesRef.current[courseId] = state;
      // Defer state update out of any synchronous setProgress(prev => saveProgressState(...)) updater
      if (syncingIndicatorTimerRef.current === null) {
        syncingIndicatorTimerRef.current = window.setTimeout(() => {
          syncingIndicatorTimerRef.current = null;
          setSyncStatus('syncing');
        }, 0);
      }
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        void flushPendingWrites();
      }, CLOUD_SAVE_DEBOUNCE_MS);
    },
    [flushPendingWrites]
  );

  // Listen to every local progress save and debounce cloud push
  useEffect(() => {
    const unsubscribe = subscribeProgressSaved(scheduleCloudPush);
    return () => {
      unsubscribe();
      if (syncingIndicatorTimerRef.current !== null) {
        window.clearTimeout(syncingIndicatorTimerRef.current);
        syncingIndicatorTimerRef.current = null;
      }
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [scheduleCloudPush]);

  // Flush pending saves when the user hides or leaves the tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingWrites();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushPendingWrites]);

  // Subscribe to Firebase Auth state & complete any mobile web redirect result
  useEffect(() => {
    void completeRedirectSignIn(auth);
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        clearCloudDocCache();
        lastCloudFingerprintRef.current = {};
        pendingWritesRef.current = {};
        setProfileReadyUid(null);
        setSyncStatus('idle');
        setSyncError(null);
      }
    });
    return unsubscribe;
  }, []);

  // Ensure /users/{uid} profile exists before any courseSaves access (Master Gate)
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    setSyncStatus('syncing');
    setSyncError(null);

    const switchSeqAtStart = getUserCourseSwitchSeq();
    ensureUserProfileDoc(user, getActiveCourseId(), getShowJaRomaji())
      .then(async (prefs) => {
        if (cancelled) return;
        if (prefs.showJaRomaji !== getShowJaRomaji()) {
          setShowJaRomaji(prefs.showJaRomaji);
        }
        // Only apply cloud activeCourse if the user didn't manually switch courses while loading,
        // and ALWAYS load the course bundle before committing the switch.
        if (
          getUserCourseSwitchSeq() === switchSeqAtStart &&
          prefs.activeCourse !== getActiveCourseId()
        ) {
          await switchActiveCourse(prefs.activeCourse, { isUserInitiated: false });
        }
        if (cancelled) return;
        setProfileReadyUid(user.uid);
      })
      .catch((err) => {
        if (cancelled) return;
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Could not initialize cloud profile.');
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Reconcile & live-subscribe to active course save once profile is ready
  useEffect(() => {
    if (!authReady || !user || profileReadyUid !== user.uid) return;
    let cancelled = false;
    let unsubscribeSnapshot: (() => void) | null = null;
    const uid = user.uid;

    setSyncStatus('syncing');
    setSyncError(null);

    const localState = loadProgressState(activeCourse);
    loadAndReconcileCourseSave(uid, activeCourse, localState)
      .then(({ state, fingerprint }) => {
        if (cancelled) return;
        lastCloudFingerprintRef.current[activeCourse] = fingerprint;
        emitHydration(activeCourse, state);
        setSyncStatus('synced');

        unsubscribeSnapshot = subscribeToCourseSave(
          uid,
          activeCourse,
          (remoteState, remoteFp) => {
            if (lastCloudFingerprintRef.current[activeCourse] === remoteFp) return;
            lastCloudFingerprintRef.current[activeCourse] = remoteFp;
            emitHydration(activeCourse, remoteState);
            setSyncStatus('synced');
          },
          (err) => {
            setSyncStatus('error');
            setSyncError(err instanceof Error ? err.message : 'Live cloud sync error');
          }
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Failed to load cloud save.');
      });

    // Keep activeCourse synced on /users/{uid}
    void updateUserPreferencesInCloud(uid, { activeCourse }).catch(() => {});

    return () => {
      cancelled = true;
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, [authReady, user, profileReadyUid, activeCourse, emitHydration]);

  const signInWithGoogle = useCallback(async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setSyncError(null);
    try {
      await signInWithGoogleSmart(auth, googleProvider);
    } catch (err) {
      const friendly = formatGoogleAuthError(err);
      if (friendly) {
        setSyncError(friendly);
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [isSigningIn]);

  const signOutAccount = useCallback(async () => {
    await flushPendingWrites();
    await signOutNativeGoogleIfPresent();
    await signOut(auth);
  }, [flushPendingWrites]);

  const syncNow = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser || profileReadyUidRef.current !== currentUser.uid) return;
    const cid = getActiveCourseId();
    pendingWritesRef.current[cid] = loadProgressState(cid);
    lastCloudFingerprintRef.current[cid] = '';
    await flushPendingWrites();
  }, [flushPendingWrites]);

  const value = useMemo<FirebaseAuthContextValue>(
    () => ({
      user,
      authReady,
      isSigningIn,
      syncStatus,
      syncError,
      lastHydration,
      signInWithGoogle,
      signOutAccount,
      syncNow,
    }),
    [
      user,
      authReady,
      isSigningIn,
      syncStatus,
      syncError,
      lastHydration,
      signInWithGoogle,
      signOutAccount,
      syncNow,
    ]
  );

  return (
    <CloudHydrationContext.Provider value={lastHydration}>
      <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>
    </CloudHydrationContext.Provider>
  );
};

/**
 * Lightweight subscription for root `<App>` so cloud `syncStatus` flips (`idle` -> `syncing` -> `synced`)
 * during gameplay do NOT trigger full-app React re-renders.
 */
export function useCloudHydration(): CloudHydrationEvent | null {
  return useContext(CloudHydrationContext);
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  }
  return ctx;
}

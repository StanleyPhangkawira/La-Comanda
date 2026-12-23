import { User } from 'firebase/auth';
import {
  Unsubscribe,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { CourseId } from '../courses/activeCourse';
import { PlayerProgressState } from '../types/game';
import { sanitizeProgressState } from '../utils/progressMigration';
import { OperationType, db, handleFirestoreError } from './firebaseClient';
import {
  MAX_DISPLAY_NAME_LENGTH,
  MAX_PHOTO_URL_LENGTH,
  buildCourseSaveMutablePayload,
  buildProgressFingerprint,
  clampString,
  isValidCourseId,
  isValidFirestoreId,
  mergeLocalAndCloudProgress,
} from './cloudSaveValidation';

export interface CloudUserProfilePrefs {
  activeCourse: CourseId;
  showJaRomaji: boolean;
}

const existingCourseDocKeys = new Set<string>();

function courseDocKey(uid: string, courseId: CourseId): string {
  return `${uid}:${courseId}`;
}

export function clearCloudDocCache(): void {
  existingCourseDocKeys.clear();
}

export async function ensureUserProfileDoc(
  user: User,
  localActiveCourse: CourseId,
  localShowJaRomaji: boolean
): Promise<CloudUserProfilePrefs> {
  const uid = user.uid;
  if (!isValidFirestoreId(uid)) {
    throw new Error('Invalid user UID for Firestore profile.');
  }
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const displayName = clampString(user.displayName || 'Chef', MAX_DISPLAY_NAME_LENGTH);
  const photoURL = clampString(user.photoURL || '', MAX_PHOTO_URL_LENGTH);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid,
        displayName,
        photoURL,
        activeCourse: localActiveCourse,
        showJaRomaji: Boolean(localShowJaRomaji),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return { activeCourse: localActiveCourse, showJaRomaji: Boolean(localShowJaRomaji) };
  }

  const data = snap.data() as Record<string, unknown>;
  const remoteCourse: CourseId = isValidCourseId(String(data.activeCourse || ''))
    ? (data.activeCourse as CourseId)
    : localActiveCourse;
  const remoteRomaji =
    typeof data.showJaRomaji === 'boolean' ? data.showJaRomaji : Boolean(localShowJaRomaji);

  if (data.displayName !== displayName || data.photoURL !== photoURL) {
    try {
      await updateDoc(ref, {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return { activeCourse: remoteCourse, showJaRomaji: remoteRomaji };
}

export async function updateUserPreferencesInCloud(
  uid: string,
  patch: Partial<CloudUserProfilePrefs>
): Promise<void> {
  if (!isValidFirestoreId(uid)) return;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.activeCourse && isValidCourseId(patch.activeCourse)) {
    payload.activeCourse = patch.activeCourse;
  }
  if (typeof patch.showJaRomaji === 'boolean') {
    payload.showJaRomaji = patch.showJaRomaji;
  }
  if (Object.keys(payload).length <= 1) return;

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadAndReconcileCourseSave(
  uid: string,
  courseId: CourseId,
  localState: PlayerProgressState
): Promise<{ state: PlayerProgressState; fingerprint: string }> {
  if (!isValidFirestoreId(uid) || !isValidCourseId(courseId)) {
    return { state: localState, fingerprint: buildProgressFingerprint(localState) };
  }

  const path = `users/${uid}/courseSaves/${courseId}`;
  const ref = doc(db, 'users', uid, 'courseSaves', courseId);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    const cleanLocal = sanitizeProgressState(localState);
    const mutable = buildCourseSaveMutablePayload(cleanLocal);
    try {
      await setDoc(ref, {
        uid,
        courseId,
        ...mutable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingCourseDocKeys.add(courseDocKey(uid, courseId));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return { state: cleanLocal, fingerprint: JSON.stringify(mutable) };
  }

  existingCourseDocKeys.add(courseDocKey(uid, courseId));
  const cloudState = sanitizeProgressState(snap.data());
  const cloudFingerprint = buildProgressFingerprint(cloudState);
  const merged = mergeLocalAndCloudProgress(localState, cloudState);
  const mergedMutable = buildCourseSaveMutablePayload(merged);
  const mergedFingerprint = JSON.stringify(mergedMutable);

  if (mergedFingerprint !== cloudFingerprint) {
    try {
      await updateDoc(ref, {
        ...mergedMutable,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return { state: merged, fingerprint: mergedFingerprint };
}

export async function pushCourseSaveToCloud(
  uid: string,
  courseId: CourseId,
  state: PlayerProgressState,
  lastKnownFingerprint?: string
): Promise<{ fingerprint: string; pushed: boolean }> {
  if (!isValidFirestoreId(uid) || !isValidCourseId(courseId)) {
    return { fingerprint: lastKnownFingerprint ?? '', pushed: false };
  }

  const path = `users/${uid}/courseSaves/${courseId}`;
  const ref = doc(db, 'users', uid, 'courseSaves', courseId);
  const key = courseDocKey(uid, courseId);
  const mutable = buildCourseSaveMutablePayload(state);
  const fingerprint = JSON.stringify(mutable);

  if (lastKnownFingerprint !== undefined && fingerprint === lastKnownFingerprint) {
    return { fingerprint, pushed: false };
  }

  let exists = existingCourseDocKeys.has(key);
  if (!exists) {
    try {
      const snap = await getDoc(ref);
      exists = snap.exists();
      if (exists) existingCourseDocKeys.add(key);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (exists) {
    try {
      await updateDoc(ref, {
        ...mutable,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        uid,
        courseId,
        ...mutable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingCourseDocKeys.add(key);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return { fingerprint, pushed: true };
}

export function subscribeToCourseSave(
  uid: string,
  courseId: CourseId,
  onRemoteState: (state: PlayerProgressState, fingerprint: string) => void,
  onSyncError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/courseSaves/${courseId}`;
  const ref = doc(db, 'users', uid, 'courseSaves', courseId);

  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists() || snapshot.metadata.hasPendingWrites) return;
      existingCourseDocKeys.add(courseDocKey(uid, courseId));
      const remoteState = sanitizeProgressState(snapshot.data());
      onRemoteState(remoteState, buildProgressFingerprint(remoteState));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onSyncError(wrapped);
      }
    }
  );
}

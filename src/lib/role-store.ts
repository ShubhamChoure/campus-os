'use client';

import { useSyncExternalStore } from 'react';
import { useUser } from './db';
import { normalizeRole, type UserRole } from './roles';

const ROLE_STORAGE_KEY = 'campusos_preview_role_v1';
const ROLE_EVENT = 'campusos-role-change';

function readStoredRole(): UserRole {
  if (typeof window === 'undefined') return 'student';
  try {
    return normalizeRole(window.localStorage.getItem(ROLE_STORAGE_KEY), 'student');
  } catch {
    return 'student';
  }
}

export function setPreviewRole(role: UserRole): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    window.dispatchEvent(new Event(ROLE_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function clearPreviewRole(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ROLE_STORAGE_KEY);
    window.dispatchEvent(new Event(ROLE_EVENT));
  } catch {
    // ignore storage errors
  }
}

function subscribeRole(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === ROLE_STORAGE_KEY) callback();
  };
  window.addEventListener(ROLE_EVENT, callback);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(ROLE_EVENT, callback);
    window.removeEventListener('storage', onStorage);
  };
}

const PUBLIC_SELF_ROLES: UserRole[] = ['prospective', 'student', 'guardian'];

/**
 * Returns the active user role across the entire app:
 * - When authenticated via Supabase, trusts the authoritative DB `profiles.role` first.
 *   Client-editable `user_metadata.role` is only accepted for non-privileged roles.
 * - When browsing as a guest / evaluator, uses the selected preview role stored locally.
 */
export function useActiveRole(): {
  role: UserRole;
  ready: boolean;
  isAuthenticated: boolean;
  canSwitchPreview: boolean;
  setRole: (role: UserRole) => void;
} {
  const { user, profileRole, ready } = useUser();
  const previewRole = useSyncExternalStore<UserRole>(subscribeRole, readStoredRole, () => 'student');

  let authRole: UserRole | null = null;
  if (user) {
    if (profileRole) {
      authRole = normalizeRole(profileRole, 'student');
    } else if (user.user_metadata?.role) {
      const candidate = normalizeRole(user.user_metadata.role, 'student');
      // Never allow client-writable user_metadata alone to grant admin privileges
      authRole = PUBLIC_SELF_ROLES.includes(candidate) ? candidate : 'student';
    } else {
      authRole = 'student';
    }
  }

  return {
    role: authRole ?? previewRole,
    ready,
    isAuthenticated: Boolean(user),
    canSwitchPreview: !user,
    setRole: setPreviewRole,
  };
}

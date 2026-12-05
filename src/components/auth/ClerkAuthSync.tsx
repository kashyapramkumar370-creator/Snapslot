import React, { useEffect } from 'react';
import { useUser } from '@clerk/react';
import { useAppStore } from '@/services/store';
import { Profile } from '@/types';

/**
 * ClerkAuthSync — Syncs Clerk's authenticated user into SnapSlot's Zustand
 * store (currentUser). Runs as an invisible component inside <App />.
 *
 * When a user signs in through Clerk (Email OTP, Google, or Password), this
 * component picks up the session, builds a SnapSlot Profile, and sets it
 * in the app store. Demo sessions (is_demo: true) are preserved when Clerk
 * is signed out so 1-tap Demo IDs work seamlessly alongside Clerk.
 */
export const ClerkAuthSync: React.FC = () => {
  const { isSignedIn, user, isLoaded } = useUser();
  const setCurrentUser = useAppStore(state => state.setCurrentUser);
  const currentUser = useAppStore(state => state.currentUser);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn || !user) {
      // Preserve demo sessions; only clear real Clerk sessions on sign-out
      if (currentUser && !currentUser.is_demo) {
        setCurrentUser(null);
      }
      return;
    }

    const clerkEmail = user.primaryEmailAddress?.emailAddress || '';
    const clerkFullName = user.fullName || user.firstName || clerkEmail.split('@')[0] || 'SnapSlot User';
    const clerkPhone = user.primaryPhoneNumber?.phoneNumber || '';
    const clerkAvatarUrl = user.imageUrl || undefined;

    if (currentUser && currentUser.id === user.id && currentUser.email === clerkEmail) {
      return;
    }

    const existingLocal = useAppStore.getState().registeredUsers.find(
      u => u.id === user.id || u.email.toLowerCase() === clerkEmail.toLowerCase()
    );

    let intendedRole: Profile['role'] = 'customer';
    try {
      const storedRole = window.sessionStorage.getItem('snapslot_intended_role');
      if (storedRole === 'host' || storedRole === 'customer') {
        intendedRole = storedRole;
        window.sessionStorage.removeItem('snapslot_intended_role');
      }
    } catch {
      // ignore storage errors
    }

    const profile: Profile = {
      id: user.id,
      email: clerkEmail,
      username: existingLocal?.username || user.username || undefined,
      full_name: existingLocal?.full_name || clerkFullName,
      phone: existingLocal?.phone || clerkPhone,
      role: existingLocal?.role || intendedRole,
      city: existingLocal?.city || 'Lucknow',
      avatar_url: clerkAvatarUrl,
      wallet_balance: existingLocal?.wallet_balance || 0,
      id_verified: existingLocal?.id_verified || false,
      created_at: existingLocal?.created_at || user.createdAt?.toISOString() || new Date().toISOString(),
    };

    setCurrentUser(profile);

    const { registeredUsers } = useAppStore.getState();
    if (!registeredUsers.find(u => u.id === user.id)) {
      useAppStore.setState({
        registeredUsers: [...registeredUsers, profile]
      });
    }
  }, [isSignedIn, user, isLoaded, currentUser, setCurrentUser]);

  return null;
};

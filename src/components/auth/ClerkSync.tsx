import React, { useEffect } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import { useAppStore } from '@/services/store';

export const ClerkSync: React.FC = () => {
  const { user, isLoaded, isSignedIn } = useUser();
  const { setCurrentUser, currentUser } = useAppStore();

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && user) {
      const email = user.primaryEmailAddress?.emailAddress || '';
      const fullName = user.fullName || user.firstName || email.split('@')[0];
      const avatarUrl = user.imageUrl;
      const phone = user.primaryPhoneNumber?.phoneNumber || '+91 98765 00000';

      // Only update if different
      if (!currentUser || currentUser.id !== user.id) {
        setCurrentUser({
          id: user.id,
          email,
          full_name: fullName,
          avatar_url: avatarUrl,
          phone,
          role: 'customer',
          city: 'Lucknow',
          wallet_balance: 0,
          id_verified: true, // Clerk verifies email automatically
          created_at: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString()
        });
      }
    }
  }, [isLoaded, isSignedIn, user]);

  return null;
};

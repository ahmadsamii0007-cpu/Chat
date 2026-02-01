import { useState, useEffect } from 'react';
import type { UserProfile } from '@/components/chat/UserProfileForm';

const PROFILE_STORAGE_KEY = 'anon_chat_user_profile';

export const useProfileStorage = () => {
  const [savedProfile, setSavedProfile] = useState<UserProfile | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load profile from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (stored) {
        setSavedProfile(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Failed to load saved profile:', error);
    }
    setIsLoaded(true);
  }, []);

  // Save profile to localStorage
  const saveProfile = (profile: UserProfile) => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      setSavedProfile(profile);
    } catch (error) {
      console.error('Failed to save profile:', error);
    }
  };

  // Clear saved profile
  const clearProfile = () => {
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
      setSavedProfile(null);
    } catch (error) {
      console.error('Failed to clear profile:', error);
    }
  };

  return {
    savedProfile,
    isLoaded,
    saveProfile,
    clearProfile
  };
};

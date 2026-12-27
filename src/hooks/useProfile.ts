/**
 * THE ALERTER — useProfile Hook
 *
 * Provides reactive access to the active profile session, fail-closed phone verification
 * status, and Emergency Medical ID Card (ICE) backed by secureStorage.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  authService,
  AuthUser,
  EmergencyMedicalCard,
  OtpRequestResult,
  OtpVerifyResult,
  BLANK_ICE_CARD,
} from '../services/authService';

export interface UseProfileResult {
  user: AuthUser | null;
  iceCard: EmergencyMedicalCard;
  updateProfile: (updates: Partial<Pick<AuthUser, 'fullName' | 'email' | 'avatarUrl'>>) => Promise<AuthUser>;
  requestPhoneOtp: (phone: string) => Promise<OtpRequestResult>;
  verifyPhoneOtp: (phone: string, otp: string) => Promise<OtpVerifyResult>;
  updateIceCard: (updates: Partial<EmergencyMedicalCard>) => void;
  clearIceCard: () => void;
  signOut: (wipeSensitiveLocalData?: boolean) => Promise<void>;
  refresh: () => void;
}

export function useProfile(): UseProfileResult {
  const [user, setUser] = useState<AuthUser | null>(() => authService.getCurrentUser());
  const [iceCard, setIceCard] = useState<EmergencyMedicalCard>(() =>
    authService.getEmergencyMedicalCard()
  );

  const refresh = useCallback(() => {
    setUser(authService.getCurrentUser());
    setIceCard(authService.getEmergencyMedicalCard());
  }, []);

  useEffect(() => {
    const unsubscribe = authService.subscribe((newUser) => {
      setUser(newUser);
    });
    return unsubscribe;
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<Pick<AuthUser, 'fullName' | 'email' | 'avatarUrl'>>) => {
      const updated = await authService.updateProfile(updates);
      setUser(updated);
      return updated;
    },
    []
  );

  const requestPhoneOtp = useCallback(async (phone: string) => {
    return await authService.requestPhoneOtp(phone);
  }, []);

  const verifyPhoneOtp = useCallback(async (phone: string, otp: string) => {
    const result = await authService.verifyPhoneOtp(phone, otp);
    if (result.success) {
      setUser(authService.getCurrentUser());
    }
    return result;
  }, []);

  const updateIceCard = useCallback((updates: Partial<EmergencyMedicalCard>) => {
    const current = authService.getEmergencyMedicalCard();
    const updated: EmergencyMedicalCard = {
      ...current,
      ...updates,
    };
    authService.saveEmergencyMedicalCard(updated);
    setIceCard(updated);
  }, []);

  const clearIceCard = useCallback(() => {
    authService.deleteEmergencyMedicalCard();
    setIceCard({ ...BLANK_ICE_CARD });
  }, []);

  const signOut = useCallback(async (wipeSensitiveLocalData: boolean = false) => {
    await authService.signOut(wipeSensitiveLocalData);
    setUser(authService.getCurrentUser());
    if (wipeSensitiveLocalData) {
      setIceCard({ ...BLANK_ICE_CARD });
    }
  }, []);

  return {
    user,
    iceCard,
    updateProfile,
    requestPhoneOtp,
    verifyPhoneOtp,
    updateIceCard,
    clearIceCard,
    signOut,
    refresh,
  };
}

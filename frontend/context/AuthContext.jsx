import { createContext, useCallback, useContext, useState } from 'react';
import { loadState, removeState, saveState } from '../services/storageService';
const AuthContext = createContext(null);
const DEMO_USERS = {
  student: {
    id: 'stu-1',
    role: 'student',
    name: 'Aarav Sharma',
    phone: '9876543210',
    email: 'aarav.sharma@iitcampus.ac.in',
    college: 'IIT Campus North',
    hostel: 'Aryabhatta Hostel',
    rollNumber: '23CS10042',
    favourites: ['cafe-1', 'cafe-4'],
    favouriteItems: ['item-101', 'item-201'],
    notificationsEnabled: true,
    savedPaymentMethods: [
      { id: 'pm-1', type: 'upi', label: 'PhonePe • aarav@ybl' },
      { id: 'pm-2', type: 'card', label: 'HDFC Debit •••• 4829' },
      { id: 'pm-3', type: 'wallet', label: 'CraveKart Wallet (₹320)' },
    ],
  },
  cafe: {
    id: 'owner-1',
    role: 'cafe',
    name: 'Vikram Malhotra',
    phone: '9820011223',
    email: 'biryaniblues@iitcampus.ac.in',
    college: 'IIT Campus North',
    cafeId: 'cafe-1',
    cafeName: 'Biryani Blues Canteen',
    fssai: '11524009001421',
    notificationsEnabled: true,
  },
  volunteer: {
    id: 'vol-1',
    role: 'volunteer',
    name: 'Kabir Patel',
    phone: '9811223344',
    email: 'kabir.vol@iitcampus.ac.in',
    college: 'IIT Campus North',
    hostel: 'Ramanujan Block',
    vehicle: 'Campus Cycle',
    rating: 4.9,
    isOnline: true,
    notificationsEnabled: true,
  },
};
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadState('auth_user', null));
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(() =>
    loadState('seen_onboarding', false)
  );
  const completeOnboarding = useCallback(() => {
    setHasSeenOnboarding(true);
    saveState('seen_onboarding', true);
  }, []);
  const signIn = useCallback(({ role, phone, email, profileOverrides = {} }) => {
    const base = DEMO_USERS[role] || DEMO_USERS.student;
    const nextUser = {
      ...base,
      ...profileOverrides,
      role,
      phone: phone || base.phone,
      email: email || base.email,
    };
    setUser(nextUser);
    saveState('auth_user', nextUser);
    setHasSeenOnboarding(true);
    saveState('seen_onboarding', true);
    return nextUser;
  }, []);
  const quickSwitchRole = useCallback((role) => {
    const base = DEMO_USERS[role] || DEMO_USERS.student;
    setUser(base);
    saveState('auth_user', base);
    setHasSeenOnboarding(true);
    saveState('seen_onboarding', true);
    return base;
  }, []);
  const updateProfile = useCallback((updates) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      saveState('auth_user', updated);
      return updated;
    });
  }, []);
  const toggleFavouriteCafe = useCallback((cafeId) => {
    setUser((prev) => {
      if (!prev) return prev;
      const current = prev.favourites || [];
      const nextFavs = current.includes(cafeId)
        ? current.filter((id) => id !== cafeId)
        : [...current, cafeId];
      const updated = { ...prev, favourites: nextFavs };
      saveState('auth_user', updated);
      return updated;
    });
  }, []);
  const toggleFavouriteItem = useCallback((itemId) => {
    setUser((prev) => {
      if (!prev) return prev;
      const current = prev.favouriteItems || [];
      const nextFavs = current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId];
      const updated = { ...prev, favouriteItems: nextFavs };
      saveState('auth_user', updated);
      return updated;
    });
  }, []);
  const logout = useCallback(() => {
    setUser(null);
    removeState('auth_user');
  }, []);
  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        hasSeenOnboarding,
        completeOnboarding,
        signIn,
        quickSwitchRole,
        updateProfile,
        toggleFavouriteCafe,
        toggleFavouriteItem,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
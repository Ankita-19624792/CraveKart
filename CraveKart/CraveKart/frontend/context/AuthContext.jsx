import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authApi, userApi } from '../services/api';
import { disconnectSocket } from '../services/socket';
import { loadState, removeState, saveState } from '../services/storageService';

const AuthContext = createContext(null);

const toFrontendUser = (apiUser, profileOverrides = {}) => ({
  ...apiUser,
  id: apiUser.id || apiUser._id,
  // Frontend routes use `cafe`; API/database uses `cafe_owner`.
  role: apiUser.role === 'cafe_owner' ? 'cafe' : apiUser.role,
  favourites: apiUser.favourites || ['cafe-1', 'cafe-4'],
  favouriteItems: apiUser.favouriteItems || ['item-101', 'item-201'],
  notificationsEnabled: apiUser.notificationsEnabled ?? true,
  preferences: apiUser.preferences || { budget: null, foodType: '', favouriteMood: '' },
  ...profileOverrides,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadState('auth_user', null));
  const [token, setToken] = useState(() => loadState('auth_token', null));
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(() =>
    loadState('seen_onboarding', false)
  );
  const userRef = useRef(user);
  userRef.current = user;

  // Verify stored JWT with backend on initial mount
  useEffect(() => {
    if (!token) return;
    let active = true;
    authApi
      .me(token)
      .then((res) => {
        if (!active || !res?.user) return;
        const fresh = toFrontendUser(res.user);
        setUser((prev) => {
          const merged = {
            ...prev,
            ...fresh,
            favourites: res.user.favourites ?? prev?.favourites ?? fresh.favourites,
            favouriteItems: res.user.favouriteItems ?? prev?.favouriteItems ?? fresh.favouriteItems,
            addresses: res.user.addresses ?? prev?.addresses ?? [],
          };
          saveState('auth_user', merged);
          return merged;
        });
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 401) {
          disconnectSocket();
          setUser(null);
          setToken(null);
          removeState('auth_user');
          removeState('auth_token');
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  const completeOnboarding = useCallback(() => {
    setHasSeenOnboarding(true);
    saveState('seen_onboarding', true);
  }, []);

  const signIn = useCallback(({ authenticatedUser, authToken, profileOverrides = {} }) => {
    if (!authenticatedUser || !authToken) {
      throw new Error('A valid backend user and token are required.');
    }
    const nextUser = toFrontendUser(authenticatedUser, profileOverrides);
    setUser(nextUser);
    setToken(authToken);
    saveState('auth_user', nextUser);
    saveState('auth_token', authToken);
    setHasSeenOnboarding(true);
    saveState('seen_onboarding', true);
    return nextUser;
  }, []);

  const quickSwitchRole = useCallback(
    async (role, extra = {}) => {
      const data = await authApi.demoLogin({
        role: role === 'cafe' ? 'cafe_owner' : role,
      });
      return signIn({
        authenticatedUser: data.user,
        authToken: data.token,
        profileOverrides: extra.profileOverrides || {},
      });
    },
    [signIn]
  );

  const updateProfile = useCallback((updates) => {
    setUser((previous) => {
      if (!previous) return previous;
      const updated = toFrontendUser({ ...previous, ...updates });
      saveState('auth_user', updated);
      return updated;
    });
  }, []);

  const updateUserPreferences = useCallback(
    async (prefs) => {
      if (!token) {
        throw new Error('Please sign in to save your preferences.');
      }
      const res = await userApi.updatePreferences(token, prefs);
      if (res?.user) {
        setUser((previous) => {
          if (!previous) return previous;
          const updated = toFrontendUser({ ...previous, preferences: res.user.preferences });
          saveState('auth_user', updated);
          return updated;
        });
      }
      return res;
    },
    [token]
  );

  const toggleFavouriteCafe = useCallback(
    (cafeId) => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      const current = currentUser.favourites || [];
      const favourites = current.includes(cafeId)
        ? current.filter((id) => id !== cafeId)
        : [...current, cafeId];
      const updated = { ...currentUser, favourites };
      setUser(updated);
      saveState('auth_user', updated);
      if (token) {
        userApi.updateProfile(token, { favourites }).catch(() => {});
      }
    },
    [token]
  );

  const toggleFavouriteItem = useCallback(
    (itemId) => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      const current = currentUser.favouriteItems || [];
      const favouriteItems = current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId];
      const updated = { ...currentUser, favouriteItems };
      setUser(updated);
      saveState('auth_user', updated);
      if (token) {
        userApi.updateProfile(token, { favouriteItems }).catch(() => {});
      }
    },
    [token]
  );

  const logout = useCallback(() => {
    disconnectSocket();
    setUser(null);
    setToken(null);
    removeState('auth_user');
    removeState('auth_token');
    removeState('cart');
    removeState('notifications');
    removeState('addresses');
    removeState('selected_address_id');
    removeState('verifications');
    removeState('community_msgs');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        hasSeenOnboarding,
        completeOnboarding,
        signIn,
        quickSwitchRole,
        updateProfile,
        updateUserPreferences,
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
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { userApi } from '../services/api';
import { INITIAL_ADDRESSES } from '../services/mockData';
import { loadState, saveState } from '../services/storageService';
import { useAuth } from './AuthContext';

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const { user, token } = useAuth();
  const [addresses, setAddresses] = useState(() =>
    loadState('addresses', INITIAL_ADDRESSES)
  );
  const [selectedAddressId, setSelectedAddressId] = useState(() => {
    const saved = loadState('selected_address_id', null);
    if (saved) return saved;
    const def = INITIAL_ADDRESSES.find((a) => a.isDefault);
    return def ? def.id : INITIAL_ADDRESSES[0].id;
  });
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  // Sync saved addresses from MongoDB user profile when logged in
  useEffect(() => {
    if (Array.isArray(user?.addresses) && user.addresses.length > 0) {
      setAddresses(user.addresses);
      saveState('addresses', user.addresses);
      setSelectedAddressId((prevId) => {
        if (user.addresses.some((a) => a.id === prevId)) return prevId;
        const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
        if (def) saveState('selected_address_id', def.id);
        return def?.id || prevId;
      });
    }
  }, [user?.addresses]);

  const syncAddressesToServer = useCallback(
    (nextAddresses) => {
      if (token) {
        userApi.updateProfile(token, { addresses: nextAddresses }).catch(() => {});
      }
    },
    [token]
  );

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) || addresses[0] || null;
  const selectAddress = useCallback((id) => {
    setSelectedAddressId(id);
    saveState('selected_address_id', id);
    setIsPickerOpen(false);
  }, []);
  const addAddress = useCallback(
    (addr) => {
      const newAddr = {
        ...addr,
        id: `addr-${Date.now()}`,
      };
      setAddresses((prev) => {
        const updated = addr.isDefault
          ? prev.map((a) => ({ ...a, isDefault: false })).concat(newAddr)
          : prev.concat(newAddr);
        saveState('addresses', updated);
        syncAddressesToServer(updated);
        return updated;
      });
      setSelectedAddressId(newAddr.id);
      saveState('selected_address_id', newAddr.id);
      return newAddr;
    },
    [syncAddressesToServer]
  );
  const updateAddress = useCallback(
    (id, updates) => {
      setAddresses((prev) => {
        const updated = prev.map((a) => {
          if (a.id === id) return { ...a, ...updates };
          if (updates.isDefault) return { ...a, isDefault: false };
          return a;
        });
        saveState('addresses', updated);
        syncAddressesToServer(updated);
        return updated;
      });
    },
    [syncAddressesToServer]
  );
  const deleteAddress = useCallback(
    (id) => {
      setAddresses((prev) => {
        const filtered = prev.filter((a) => a.id !== id);
        saveState('addresses', filtered);
        syncAddressesToServer(filtered);
        if (selectedAddressId === id && filtered.length > 0) {
          setSelectedAddressId(filtered[0].id);
          saveState('selected_address_id', filtered[0].id);
        }
        return filtered;
      });
    },
    [selectedAddressId, syncAddressesToServer]
  );
  return (
    <LocationContext.Provider
      value={{
        addresses,
        selectedAddress,
        isPickerOpen,
        setIsPickerOpen,
        selectAddress,
        addAddress,
        updateAddress,
        deleteAddress,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}
export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationContext must be used within LocationProvider');
  return ctx;
}
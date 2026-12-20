import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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
  const addressesRef = useRef(addresses);
  addressesRef.current = addresses;

  const [selectedAddressId, setSelectedAddressId] = useState(() => {
    const saved = loadState('selected_address_id', null);
    if (saved) return saved;
    const def = INITIAL_ADDRESSES.find((a) => a.isDefault);
    return def ? def.id : INITIAL_ADDRESSES[0].id;
  });
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  // Sync saved addresses from MongoDB user profile (even when empty array []) or reset on logout
  useEffect(() => {
    if (!user) {
      setAddresses(INITIAL_ADDRESSES);
      const def = INITIAL_ADDRESSES.find((a) => a.isDefault) || INITIAL_ADDRESSES[0];
      setSelectedAddressId(def?.id || null);
      return;
    }
    if (Array.isArray(user.addresses)) {
      setAddresses(user.addresses);
      saveState('addresses', user.addresses);
      setSelectedAddressId((prevId) => {
        if (user.addresses.length === 0) return null;
        if (user.addresses.some((a) => a.id === prevId)) return prevId;
        const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
        if (def) saveState('selected_address_id', def.id);
        return def?.id || null;
      });
    }
  }, [user]);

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
      const prev = addressesRef.current;
      const updated = addr.isDefault
        ? prev.map((a) => ({ ...a, isDefault: false })).concat(newAddr)
        : prev.concat(newAddr);
      setAddresses(updated);
      saveState('addresses', updated);
      setSelectedAddressId(newAddr.id);
      saveState('selected_address_id', newAddr.id);
      syncAddressesToServer(updated);
      return newAddr;
    },
    [syncAddressesToServer]
  );
  const updateAddress = useCallback(
    (id, updates) => {
      const updated = addressesRef.current.map((a) => {
        if (a.id === id) return { ...a, ...updates };
        if (updates.isDefault) return { ...a, isDefault: false };
        return a;
      });
      setAddresses(updated);
      saveState('addresses', updated);
      syncAddressesToServer(updated);
    },
    [syncAddressesToServer]
  );
  const deleteAddress = useCallback(
    (id) => {
      const filtered = addressesRef.current.filter((a) => a.id !== id);
      setAddresses(filtered);
      saveState('addresses', filtered);
      if (selectedAddressId === id) {
        const nextId = filtered[0]?.id || null;
        setSelectedAddressId(nextId);
        saveState('selected_address_id', nextId);
      }
      syncAddressesToServer(filtered);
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

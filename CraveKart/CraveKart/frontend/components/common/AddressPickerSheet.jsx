import { useState } from 'react';
import { Briefcase, Check, Home, MapPin, Plus, Trash2 } from 'lucide-react';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import BottomSheet from './BottomSheet';
const HOSTEL_PRESETS = [
  'Aryabhatta Hostel',
  'Gargi Hostel',
  'Ramanujan Block',
  'Sarabhai Hostel',
  'Central Library',
  'Academic Block',
];
export default function AddressPickerSheet() {
  const {
    addresses,
    selectedAddress,
    isPickerOpen,
    setIsPickerOpen,
    selectAddress,
    addAddress,
    deleteAddress,
  } = useLocationContext();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    label: 'Hostel',
    hostel: 'Aryabhatta Hostel',
    block: '',
    room: '',
    landmark: '',
    isDefault: true,
  });
  const handleSave = (e) => {
    e.preventDefault();
    if (!form.hostel.trim() || !form.room.trim()) {
      showToast('Please enter hostel/building and room details', 'error');
      return;
    }
    addAddress({
      ...form,
      block: form.block.trim() || 'Main Wing',
    });
    showToast('Delivery address added', 'success');
    setAdding(false);
    setIsPickerOpen(false);
    setForm({
      label: 'Hostel',
      hostel: 'Aryabhatta Hostel',
      block: '',
      room: '',
      landmark: '',
      isDefault: true,
    });
  };
  const getLabelIcon = (label) => {
    if (label === 'Home') return <Home size={16} />;
    if (label === 'Other') return <Briefcase size={16} />;
    return <MapPin size={16} />;
  };
  return (
    <BottomSheet
      isOpen={isPickerOpen}
      onClose={() => {
        setAdding(false);
        setIsPickerOpen(false);
      }}
      title={adding ? 'Add Campus Address' : 'Select Delivery Location'}
    >
      {!adding ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            className="btn btn-secondary btn-block"
            style={{ justifyContent: 'flex-start', color: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
            onClick={() => setAdding(true)}
          >
            <Plus size={18} />
            <span>Add New Hostel / Campus Address</span>
          </button>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)', marginTop: 4 }}>
            SAVED ADDRESSES
          </div>
          {addresses.map((addr) => {
            const isSelected = selectedAddress?.id === addr.id;
            return (
              <div
                key={addr.id}
                onClick={() => selectAddress(addr.id)}
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-card)',
                  border: `1.5px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  background: isSelected ? 'var(--color-primary-light)' : 'var(--color-bg-surface)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                }}
              >
                <div style={{ color: isSelected ? 'var(--color-primary)' : 'var(--color-text-secondary)', marginTop: 2 }}>
                  {getLabelIcon(addr.label)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 14 }}>{addr.label}</strong>
                    {isSelected && <Check size={14} color="var(--color-primary)" />}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--color-text-primary)', marginTop: 2 }}>
                                        {addr.hostel}, {addr.block}, {addr.room}
                  </div>
                  {addr.landmark && (
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                      Landmark: {addr.landmark}
                    </div>
                  )}
                </div>
                {addresses.length > 1 && (
                  <button
                    type="button"
                    aria-label="Delete address"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteAddress(addr.id);
                      showToast('Address removed');
                    }}
                    style={{ color: 'var(--color-text-muted)', padding: 4 }}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">Save As</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['Hostel', 'Home', 'Other'].map((lbl) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, label: lbl }))}
                  className={`btn btn-sm ${form.label === lbl ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Hostel / Campus Building *</label>
            <select
              className="form-select"
              value={HOSTEL_PRESETS.includes(form.hostel) ? form.hostel : 'custom'}
              onChange={(e) => {
                const val = e.target.value;
                setForm((f) => ({ ...f, hostel: val === 'custom' ? '' : val }));
              }}
            >
              {HOSTEL_PRESETS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
              <option value="custom">Other Campus Location</option>
            </select>
            {!HOSTEL_PRESETS.includes(form.hostel) && (
              <input
                className="form-input"
                style={{ marginTop: 6 }}
                placeholder="Enter hostel or building name"
                value={form.hostel}
                onChange={(e) => setForm((f) => ({ ...f, hostel: e.target.value }))}
              />
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Block / Wing</label>
              <input
                className="form-input"
                placeholder="e.g. Block B"
                value={form.block}
                onChange={(e) => setForm((f) => ({ ...f, block: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Room / Spot *</label>
              <input
                className="form-input"
                placeholder="e.g. Room 204"
                value={form.room}
                onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Landmark (Optional)</label>
            <input
              className="form-input"
              placeholder="e.g. Near Night Canteen Gate"
              value={form.landmark}
              onChange={(e) => setForm((f) => ({ ...f, landmark: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setAdding(false)}>
              Back
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Save & Deliver Here
            </button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
}
const User = require('../models/User');

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.status(200).json({ user });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ message: 'Could not fetch profile.' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const allowed = ['name', 'college', 'hostel', 'phone', 'favourites', 'favouriteItems', 'addresses'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] === undefined) continue;
      if (key === 'favourites' || key === 'favouriteItems') {
        if (!Array.isArray(req.body[key]) || req.body[key].length > 100) {
          return res.status(400).json({ message: `${key} must be an array of at most 100 items.` });
        }
        const validIds = req.body[key].every(
          (id) => typeof id === 'string' && id.trim().length > 0 && id.length <= 64
        );
        if (!validIds) {
          return res.status(400).json({ message: `All ${key} entries must be valid string IDs.` });
        }
        updates[key] = req.body[key].map((id) => id.trim());
      } else if (key === 'addresses') {
        if (!Array.isArray(req.body.addresses) || req.body.addresses.length > 20) {
          return res.status(400).json({ message: 'addresses must be an array of at most 20 addresses.' });
        }
        const cleanedAddresses = [];
        for (const a of req.body.addresses) {
          if (!a || typeof a !== 'object') {
            return res.status(400).json({ message: 'Each address must be an object.' });
          }
          const str = (v, max = 120) => String(v || '').trim().slice(0, max);
          if (!str(a.hostel) && !str(a.label)) {
            return res.status(400).json({ message: 'Each address requires a label or hostel.' });
          }
          cleanedAddresses.push({
            id: str(a.id || `addr-${Date.now()}`, 64),
            label: str(a.label, 60),
            hostel: str(a.hostel, 100),
            block: str(a.block, 40),
            room: str(a.room, 40),
            landmark: str(a.landmark, 120),
            isDefault: Boolean(a.isDefault),
          });
        }
        updates.addresses = cleanedAddresses;
      } else {
        updates[key] = typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key];
      }
    }
    if (!Object.keys(updates).length) return res.status(400).json({ message: 'Provide at least one editable profile field.' });
    if (updates.name !== undefined && updates.name.length < 2) return res.status(400).json({ message: 'Name must contain at least 2 characters.' });

    const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { returnDocument: 'after', runValidators: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.status(200).json({ message: 'Profile updated successfully.', user });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(400).json({ message: 'Could not update profile. Check the values and try again.' });
  }
};

const updatePreferences = async (req, res) => {
  try {
    const allowed = ['budget', 'foodType', 'favouriteMood'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[`preferences.${key}`] = req.body[key];
    }
    if (!Object.keys(updates).length) return res.status(400).json({ message: 'Provide at least one preference to update.' });
    if (updates['preferences.budget'] !== undefined && updates['preferences.budget'] !== null && Number(updates['preferences.budget']) < 0) {
      return res.status(400).json({ message: 'Budget cannot be negative.' });
    }
    const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { returnDocument: 'after', runValidators: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.status(200).json({ message: 'Preferences updated successfully.', user });
  } catch (error) {
    console.error('Update preferences error:', error);
    return res.status(400).json({ message: 'Could not update preferences. Check the values and try again.' });
  }
};

module.exports = { getProfile, updateProfile, updatePreferences };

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
      if (req.body[key] !== undefined) {
        if (['favourites', 'favouriteItems', 'addresses'].includes(key) && !Array.isArray(req.body[key])) {
          return res.status(400).json({ message: `${key} must be an array.` });
        }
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

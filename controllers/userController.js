
const User = require('../models/User');

// GET logged-in user's profile
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select('-password');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json({ user });

    } catch (error) {
        res.status(500).json({
            message: 'Server error'
        });
    }
};

// UPDATE user profile
const updateProfile = async (req, res) => {
    try {
        const { name } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { name },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json({
            message: 'Profile updated successfully',
            user
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error'
        });
    }
};

// UPDATE food preferences
const updatePreferences = async (req, res) => {
    try {
        const {
            budget,
            foodType,
            favouriteMood
        } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                preferences: {
                    budget,
                    foodType,
                    favouriteMood
                }
            },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json({
            message: 'Preferences updated successfully',
            user
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error'
        });
    }
};

module.exports = {
    getProfile,
    updateProfile,
    updatePreferences
};

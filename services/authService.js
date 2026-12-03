
const User = require('../models/User');
const bcrypt = require('bcryptjs');

const registerUser = async (userData) => {

    const { name, email, password } = userData;

    if (!name || !email || !password) {
        throw new Error('Please provide name, email and password');
    }


    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        throw new Error('Please provide a valid email');
    }

    if (password.length < 8) {
        throw new Error('Password must contain at least 8 characters');
    }

   
    const existingUser = await User.findOne({
        email: email.trim().toLowerCase()
    });

    if (existingUser) {
        throw new Error('Email is already registered');
    }


    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: hashedPassword
    });

    return {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        preferences: newUser.preferences
    };
};

module.exports = { registerUser };


const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ['student', 'cafe_owner', 'admin'],
        default: 'student'
    },

    preferences: {
        budget: {
            type: Number,
            default: null
        },
        foodType: {
            type: String,
            default: null
        },
        favouriteMood: {
            type: String,
            default: null
        }
    }

}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);


const crypto = require('crypto');
const User = require('../models/User');
const Cafe = require('../models/Cafe');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const generateToken = (user) =>
  jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

const publicUser = (user, cafe = null) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  college: user.college || '',
  hostel: user.hostel || '',
  phone: user.phone || '',
  vehicle: user.vehicle || 'Campus Cycle',
  isOnline: user.isOnline ?? true,
  rating: user.rating ?? 4.9,
  designation: user.designation || '',
  cafeId: cafe ? (cafe.slugId || cafe._id.toString()) : (user.cafeSlugId || ''),
  cafeName: cafe ? cafe.name : '',
  fssai: cafe ? cafe.fssai : '',
  hybePoints: user.hybePoints ?? 0,
  completedOrdersCount: user.completedOrdersCount ?? 0,
  favourites: Array.isArray(user.favourites) ? user.favourites : ['cafe-1', 'cafe-4'],
  favouriteItems: Array.isArray(user.favouriteItems) ? user.favouriteItems : ['item-101', 'item-201'],
  addresses: Array.isArray(user.addresses) ? user.addresses : [],
  preferences: user.preferences,
});

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findCafeForOwner = async (user, fallbackSlug = '') => {
  const byOwner = await Cafe.findOne({ owner: user._id });
  if (byOwner) return byOwner;
  return fallbackSlug ? Cafe.findOne({ slugId: fallbackSlug }) : null;
};

const DEMO_EMAIL_BY_ROLE = {
  student: 'aarav.sharma@iitcampus.ac.in',
  admin: 'admin@cravekart.campus.in',
  volunteer: 'kabir.vol@iitcampus.ac.in',
  cafe: 'biryaniblues@iitcampus.ac.in',
  cafe_owner: 'biryaniblues@iitcampus.ac.in',
};

const register = async (req, res) => {
  let createdUser;
  try {
    const {
      name,
      email,
      password,
      college = '',
      hostel = '',
      phone = '',
      vehicle = 'Campus Cycle',
      role = 'student',
      cafeProfile,
      volunteerCode,
    } = req.body;

    if (!name?.trim() || !email?.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Name, email and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    const normalizedRole = role === 'cafe' ? 'cafe_owner' : role;
    // Public registration never allows creating an admin account.
    if (!['student', 'cafe_owner', 'volunteer'].includes(normalizedRole)) {
      return res.status(400).json({ message: 'Invalid account role.' });
    }
    if (normalizedRole === 'volunteer') {
      const expectedVolCode = String(process.env.VOLUNTEER_INVITE_CODE || '').trim();
      if (!expectedVolCode || String(volunteerCode || '').trim() !== expectedVolCode) {
        return res.status(403).json({
          message: 'Volunteer registration requires a valid invite code from Campus Admin.',
        });
      }
    }
    if (
      normalizedRole === 'cafe_owner' &&
      (!cafeProfile?.name?.trim() || !cafeProfile?.fssai?.trim())
    ) {
      return res.status(400).json({
        message: 'Cafe name and FSSAI licence number are required for cafe-owner registration.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    if (normalizedRole === 'cafe_owner') {
      const trimmedCafeName = cafeProfile.name.trim();
      const duplicateCafe = await Cafe.findOne({
        name: new RegExp(`^${escapeRegex(trimmedCafeName)}$`, 'i'),
        isActive: { $ne: false },
      }).select('_id');
      if (duplicateCafe) {
        return res.status(409).json({
          message:
            'A cafe with this name already exists. Please sign in with its owner account or use a different cafe name.',
        });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const cafeSlugId =
      normalizedRole === 'cafe_owner' ? `cafe-${crypto.randomBytes(4).toString('hex')}` : '';

    createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      college: college.trim(),
      hostel: hostel.trim(),
      phone: phone.trim(),
      vehicle: normalizedRole === 'volunteer' ? vehicle : 'Campus Cycle',
      role: normalizedRole,
      cafeSlugId,
    });

    let cafe = null;
    if (normalizedRole === 'cafe_owner') {
      try {
        cafe = await Cafe.create({
          slugId: cafeSlugId,
          owner: createdUser._id,
          name: cafeProfile.name.trim(),
          college: college.trim() || 'MNNIT Allahabad',
          fssai: cafeProfile.fssai.trim(),
          phone: cafeProfile.phone?.trim() || phone.trim(),
          address: cafeProfile.address?.trim() || '',
          location: cafeProfile.address?.trim() || 'Campus Food Court',
          cuisines: ['Campus Specials', 'Quick Bites'],
          image:
            'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
        });
      } catch (cafeError) {
        await User.findByIdAndDelete(createdUser._id);
        throw cafeError;
      }
    }

    const token = generateToken(createdUser);
    return res.status(201).json({
      message: 'Registration successful. You are now logged in.',
      token,
      user: publicUser(createdUser, cafe),
      ...(cafe
        ? { cafe: { id: cafe.slugId || cafe._id.toString(), name: cafe.name, fssai: cafe.fssai } }
        : {}),
    });
  } catch (error) {
    if (createdUser && error.code === 11000) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This email or cafe account is already registered.' });
    }
    console.error('Registration error:', error);
    return res.status(500).json({ message: 'Could not complete registration.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password, expectedRole } = req.body;
    if (!email?.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const normalizedExpected = expectedRole === 'cafe' ? 'cafe_owner' : expectedRole;
    if (normalizedExpected && user.role !== normalizedExpected) {
      return res.status(403).json({
        message: `This account is registered as "${user.role}". Please use the matching login portal.`,
      });
    }

    const cafe =
      user.role === 'cafe_owner' ? await findCafeForOwner(user, user.cafeSlugId) : null;

    const token = generateToken(user);
    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: publicUser(user, cafe),
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Could not complete login.' });
  }
};

// Demo login signs a user in WITHOUT a password. Fail-closed unless NODE_ENV==='development'
// or ALLOW_DEMO_LOGIN==='true'; admin demo login is always blocked in production.
const isDemoLoginAllowed = () =>
  process.env.NODE_ENV === 'development' || process.env.ALLOW_DEMO_LOGIN === 'true';

const demoLogin = async (req, res) => {
  try {
    if (!isDemoLoginAllowed()) {
      return res.status(403).json({ message: 'Demo login is disabled on this server.' });
    }
    const { role = 'student' } = req.body;
    if (role === 'admin' && process.env.NODE_ENV !== 'development') {
      return res.status(403).json({ message: 'Admin demo login is disabled on this server.' });
    }
    const email = DEMO_EMAIL_BY_ROLE[role];
    if (!email) {
      return res.status(400).json({ message: 'Unsupported demo role.' });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'Demo user is not seeded yet.' });
    }

    const cafe =
      user.role === 'cafe_owner'
        ? await findCafeForOwner(user, user.cafeSlugId || 'cafe-1')
        : null;

    const token = generateToken(user);
    return res.status(200).json({
      message: 'Demo login successful.',
      token,
      user: publicUser(user, cafe),
    });
  } catch (error) {
    console.error('Demo login error:', error);
    return res.status(500).json({ message: 'Could not complete demo login.' });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    const cafe =
      user.role === 'cafe_owner' ? await findCafeForOwner(user, user.cafeSlugId) : null;
    return res.json({ user: publicUser(user, cafe) });
  } catch (error) {
    console.error('Get me error:', error);
    return res.status(500).json({ message: 'Could not load session.' });
  }
};

module.exports = { register, login, demoLogin, getMe };
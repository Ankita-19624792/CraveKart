const User = require('../models/User');

const formatVolunteer = (u) => ({
  id: u._id.toString(),
  name: u.name,
  email: u.email,
  phone: u.phone || '9811223344',
  hostel: u.hostel || 'Campus Hostel',
  vehicle: u.vehicle || 'Campus Cycle',
  rating: u.rating ?? 4.8,
  isOnline: u.isOnline ?? true,
  deliveriesToday: u.deliveriesToday ?? 0,
  totalDeliveries: u.totalDeliveries ?? 0,
});

const listVolunteers = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const vols = await User.find({ role: 'volunteer' }).sort({ deliveriesToday: -1, createdAt: 1 });
      return res.json({ volunteers: vols.map(formatVolunteer) });
    }
    if (req.user.role === 'volunteer') {
      const self = await User.findOne({ _id: req.user.id, role: 'volunteer' });
      return res.json({ volunteers: self ? [formatVolunteer(self)] : [] });
    }
    return res.status(403).json({ message: 'Not authorized to list volunteers.' });
  } catch (error) {
    console.error('List volunteers error:', error);
    return res.status(500).json({ message: 'Could not load volunteers.' });
  }
};

const toggleMyOnline = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'Volunteer not found.' });
    user.isOnline = !user.isOnline;
    await user.save();
    return res.json({ volunteer: formatVolunteer(user), isOnline: user.isOnline });
  } catch (error) {
    console.error('Toggle volunteer online error:', error);
    return res.status(500).json({ message: 'Could not toggle availability.' });
  }
};

const toggleVolunteerById = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.volunteerId, role: 'volunteer' });
    if (!user) return res.status(404).json({ message: 'Volunteer not found.' });
    user.isOnline = !user.isOnline;
    await user.save();
    return res.json({ volunteer: formatVolunteer(user) });
  } catch (error) {
    console.error('Toggle volunteer by id error:', error);
    return res.status(400).json({ message: 'Could not update volunteer status.' });
  }
};

module.exports = { listVolunteers, toggleMyOnline, toggleVolunteerById };

const express = require('express');
const router = express.Router();
const User = require('../models/User');

// GET /api/users/:firebaseUid - Get or create user profile
router.get('/:firebaseUid', async (req, res) => {
  try {
    const { firebaseUid } = req.params;
    let user = await User.findOne({ firebaseUid });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    console.error('GET user error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/users - Create or update user profile (upsert by firebaseUid)
router.post('/', async (req, res) => {
  try {
    const { firebaseUid, email, displayName, photoURL } = req.body;
    if (!firebaseUid || !email) {
      return res.status(400).json({ error: 'firebaseUid and email are required' });
    }

    const user = await User.findOneAndUpdate(
      { firebaseUid },
      { $set: { email, displayName, photoURL } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json(user);
  } catch (err) {
    console.error('POST user error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/users/:firebaseUid/preferences - Update user preferences
router.patch('/:firebaseUid/preferences', async (req, res) => {
  try {
    const { firebaseUid } = req.params;
    const user = await User.findOneAndUpdate(
      { firebaseUid },
      { $set: { preferences: req.body, updatedAt: new Date() } },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error('PATCH preferences error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

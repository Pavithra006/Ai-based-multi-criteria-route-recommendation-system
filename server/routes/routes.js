const express = require('express');
const router = express.Router();
const Route = require('../models/Route');
const User = require('../models/User');

// GET /api/routes/:userId - Get user's route history
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit) || 20;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    const [routes, total] = await Promise.all([
      Route.find({ userId })
        .sort({ searchedAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-polyline'), // Exclude heavy polyline data from list view
      Route.countDocuments({ userId }),
    ]);

    res.json({
      routes,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error('GET routes error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/routes/:userId/:routeId - Get single route with full polyline
router.get('/:userId/:routeId', async (req, res) => {
  try {
    const { userId, routeId } = req.params;
    const route = await Route.findOne({ _id: routeId, userId });
    if (!route) return res.status(404).json({ error: 'Route not found' });
    res.json(route);
  } catch (err) {
    console.error('GET single route error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/routes - Save a new route
router.post('/', async (req, res) => {
  try {
    const {
      userId,
      name,
      description,
      source,
      destination,
      distance,
      duration,
      safetyLevel,
      purpose,
      healthCondition,
      budgetRange,
      estimatedCost,
      polyline,
      budget,
    } = req.body;

    if (!userId || !name || !source || !destination) {
      return res.status(400).json({ error: 'userId, name, source, and destination are required' });
    }

    const route = new Route({
      userId,
      name,
      description,
      source,
      destination,
      distance,
      duration,
      safetyLevel,
      purpose,
      healthCondition,
      budgetRange,
      estimatedCost,
      polyline,
      budget,
    });

    await route.save();

    // Update user stats
    const distanceNum = parseFloat(distance?.replace(' km', '') || '0');
    await User.findOneAndUpdate(
      { firebaseUid: userId },
      {
        $inc: {
          'stats.totalRoutes': 1,
          'stats.totalDistance': distanceNum,
        },
        $set: { updatedAt: new Date() },
      }
    );

    res.status(201).json(route);
  } catch (err) {
    console.error('POST route error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/routes/:routeId/favorite - Toggle favorite
router.patch('/:routeId/favorite', async (req, res) => {
  try {
    const { routeId } = req.params;
    const { userId, isFavorite } = req.body;
    const route = await Route.findOneAndUpdate(
      { _id: routeId, userId },
      { $set: { isFavorite } },
      { new: true }
    );
    if (!route) return res.status(404).json({ error: 'Route not found' });
    res.json(route);
  } catch (err) {
    console.error('PATCH favorite error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/routes/:routeId - Delete a route
router.delete('/:routeId', async (req, res) => {
  try {
    const { routeId } = req.params;
    const { userId } = req.body;
    const route = await Route.findOneAndDelete({ _id: routeId, userId });
    if (!route) return res.status(404).json({ error: 'Route not found' });

    // Update stats
    const distanceNum = parseFloat(route.distance?.replace(' km', '') || '0');
    await User.findOneAndUpdate(
      { firebaseUid: userId },
      {
        $inc: {
          'stats.totalRoutes': -1,
          'stats.totalDistance': -distanceNum,
        },
      }
    );

    res.json({ message: 'Route deleted successfully' });
  } catch (err) {
    console.error('DELETE route error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

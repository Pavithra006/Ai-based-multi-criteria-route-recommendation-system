const mongoose = require('mongoose');
const User = require('./models/User');
const Route = require('./models/Route');
require('dotenv').config({ path: '../.env' }); // load from project root

const MONGODB_URI = 'mongodb://localhost:27017/smartroute';

async function seedAndShow() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB at smartroute database\n');

    // -- Create some dummy users --
    const dummyUser = await User.findOneAndUpdate(
      { firebaseUid: 'dummy-uid-123' },
      {
        email: 'jenny.appleseed@example.com',
        displayName: 'Jenny Appleseed',
        preferences: {
            defaultPurpose: 'Tour & Outings',
            defaultHealthCondition: 'None',
            defaultBudgetRange: 'Low',
            defaultSafetyPriority: 'Very High',
        },
        stats: { totalRoutes: 2, totalDistance: 35.5 }
      },
      { upsert: true, new: true }
    );

    // -- Create some dummy routes --
    await Route.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId('60d5ecb54d5c9a001f6fd9a1') },
        {
          userId: 'dummy-uid-123',
          name: 'Scenic Coastal Drive',
          description: 'A beautiful route avoiding city traffic.',
          source: 'Downtown Seattle',
          destination: 'Alki Beach',
          distance: '15.2 km',
          duration: '28 mins',
          safetyLevel: 'High',
          purpose: 'Tour & Outings',
          estimatedCost: 15.5
        },
        { upsert: true, new: true }
    );

    await Route.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId('60d5ecb54d5c9a001f6fd9a2') },
        {
          userId: 'dummy-uid-123',
          name: 'Fastest Highway Route',
          description: 'Direct commute via highway.',
          source: 'Downtown Seattle',
          destination: 'Bellevue Square',
          distance: '20.3 km',
          duration: '22 mins',
          safetyLevel: 'Moderate',
          purpose: 'Business',
          estimatedCost: 4.0
        },
        { upsert: true, new: true }
    );

    await Route.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId('60d5ecb54d5c9a001f6fd9a3') },
        {
          userId: 'dummy-uid-123',
          name: 'Hospital Emergency Path',
          description: 'Fastest route to the nearest trauma center avoiding traffic lights.',
          source: 'University District',
          destination: 'General Hospital',
          distance: '8.1 km',
          duration: '12 mins',
          safetyLevel: 'Very High',
          purpose: 'Health & Emergency',
          healthCondition: 'Cardiac Care',
          estimatedCost: 2.0
        },
        { upsert: true, new: true }
    );

    await Route.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId('60d5ecb54d5c9a001f6fd9a4') },
        {
          userId: 'dummy-uid-123',
          name: 'Budget Backpackers Route',
          description: 'Avoids all tolls and expensive zones.',
          source: 'Airport Terminal 1',
          destination: 'Hostel Downtown',
          distance: '32.5 km',
          duration: '55 mins',
          safetyLevel: 'Low',
          purpose: 'Tour & Outings',
          budgetRange: 'Low',
          estimatedCost: 0.0
        },
        { upsert: true, new: true }
    );

    await Route.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId('60d5ecb54d5c9a001f6fd9a5') },
        {
          userId: 'test-uid-001',
          name: 'Weekend Getaway',
          description: 'Smooth driving conditions with great dining spots along the way.',
          source: 'San Francisco, CA',
          destination: 'Napa Valley, CA',
          distance: '105.0 km',
          duration: '85 mins',
          safetyLevel: 'High',
          purpose: 'Tour & Outings',
          budgetRange: 'High',
          estimatedCost: 120.0
        },
        { upsert: true, new: true }
    );


    // -- Query and Display Data --

    console.log('=== USERS COLLECTION ===');
    const users = await User.find().lean();
    if(users.length > 0) {
        console.table(users.map(u => ({
            ID: u._id?.toString(),
            Firebase_UID: u.firebaseUid,
            Name: u.displayName,
            Email: u.email,
            Total_Routes: u.stats?.totalRoutes || 0,
            Total_Distance_km: u.stats?.totalDistance || 0
        })));
    } else {
        console.log('No users found.');
    }
    
    console.log('\n=== ROUTES COLLECTION ===');
    const routes = await Route.find().lean();
    if(routes.length > 0) {
        console.table(routes.map(r => ({
            ID: r._id.toString(),
            User_ID: r.userId,
            Route_Name: r.name,
            Source: r.source && r.source.substring(0,15) + '...',
            Destination: r.destination && r.destination.substring(0,15) + '...',
            Distance: r.distance,
            Duration: r.duration,
            Safety: r.safetyLevel
        })));
    } else {
         console.log('No routes found.');
    }

    console.log('\n✅ Database view complete.');
    process.exit(0);

  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

seedAndShow();

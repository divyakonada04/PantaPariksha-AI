const mongoose = require('mongoose');

const connectDatabase = async () => {
 const uri = process.env.MONGODB_URL || process.env.MONGODB_URI || 'mongodb://localhost:27017/pantapariksha';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    console.warn('⚠️  Backend will continue but database features will not work.');
    // Do not exit — allow health check to still respond
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB error:', err.message);
});

module.exports = connectDatabase;

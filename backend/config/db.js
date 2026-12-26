const mongoose = require('mongoose');

// Connect Express to MongoDB Atlas using the connection string from backend/.env
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || mongoUri === 'your_mongodb_atlas_connection_string') {
    throw new Error(
      'MONGO_URI is missing or still set to the placeholder value in backend/.env. ' +
        'Please configure your MongoDB Atlas connection string.'
    );
  }

  // Ensure Mongoose ignores unknown query filter fields that are not in the schema
  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(mongoUri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB Atlas connected: ${connection.connection.host}/${connection.connection.name}`);

  mongoose.connection.on('error', (error) => {
    console.error('MongoDB connection error:', error.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });

  return connection;
};

module.exports = connectDB;

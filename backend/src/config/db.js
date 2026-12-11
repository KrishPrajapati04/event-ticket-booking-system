import mongoose from 'mongoose';

const serverSelectionTimeoutMS = 30_000;

export const connectDB = async (mongoUri, dbName) => {
  if (!mongoUri) {
    throw new Error('MongoDB URI is required.');
  }

  if (!dbName) {
    throw new Error('MongoDB database name is required.');
  }

  try {
    await mongoose.connect(mongoUri, {
      dbName,
      serverSelectionTimeoutMS
    });

    return mongoose.connection;
  } catch {
    console.error('MongoDB connection failed.');
    await disconnectDB();
    throw new Error('MongoDB connection failed.');
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

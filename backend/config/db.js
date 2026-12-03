const dns = require('dns');
const mongoose = require('mongoose');

let cachedConnection = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedConnection) {
    return cachedConnection;
  }

  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  const attemptConnect = async () => {
    try {
      const conn = await mongoose.connect(mongoUri);
      console.log(`MongoDB connected: ${conn.connection.host}`);
      return conn;
    } catch (error) {
      // On some Windows networks, Node's c-ares SRV lookup fails against the local DNS stub;
      // retry using public DNS resolvers for mongodb+srv:// URIs.
      if (
        mongoUri.startsWith('mongodb+srv://') &&
        (error.message.includes('querySrv') || error.code === 'ECONNREFUSED')
      ) {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        const conn = await mongoose.connect(mongoUri);
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return conn;
      }
      throw error;
    }
  };

  cachedConnection = attemptConnect().catch((err) => {
    cachedConnection = null;
    throw err;
  });

  return cachedConnection;
};

module.exports = connectDB;

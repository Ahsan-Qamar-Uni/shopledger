const mongoose = require('mongoose');

let pendingConnection = null;

/**
 * Connect to MongoDB, reusing an open or in-progress connection.
 * Rejects on failure; the next call tries again.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;

  if (!pendingConnection) {
    pendingConnection = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
      .then((conn) => {
        console.log(`MongoDB Connected: ${conn.connection.host}`);
      })
      .catch((error) => {
        console.error(`MongoDB Connection Error: ${error.message}`);
        throw error;
      })
      .finally(() => {
        pendingConnection = null;
      });
  }

  await pendingConnection;
};

module.exports = connectDB;

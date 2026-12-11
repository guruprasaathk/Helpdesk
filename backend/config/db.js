const mongoose = require('mongoose');
const dns = require('dns');

async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing. Set it in backend/.env before starting the server.');
  }

  mongoose.set('strictQuery', true);

  let conn;
  try {
    conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
  } catch (error) {
    if (
      mongoUri.startsWith('mongodb+srv://') &&
      (error.code === 'ECONNREFUSED' || error.syscall === 'querySrv' || /querySrv/i.test(error.message))
    ) {
      console.warn('[MongoDB] Local DNS refused SRV lookup; retrying with public DNS (8.8.8.8, 1.1.1.1)...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 8000,
      });
    } else {
      throw error;
    }
  }

  console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = connectDB;

const mongoose = require('mongoose');
const dns = require('dns');

async function tryConnect(uri, timeoutMs = 5000) {
  try {
    return await mongoose.connect(uri, {
      serverSelectionTimeoutMS: timeoutMs,
    });
  } catch (error) {
    if (
      uri.startsWith('mongodb+srv://') &&
      (error.code === 'ECONNREFUSED' || error.syscall === 'querySrv' || /querySrv/i.test(error.message))
    ) {
      console.warn('[MongoDB] Local DNS refused SRV lookup; retrying with public DNS (8.8.8.8, 1.1.1.1)...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      return await mongoose.connect(uri, {
        serverSelectionTimeoutMS: timeoutMs,
      });
    }
    throw error;
  }
}

async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing. Set it in backend/.env before starting the server.');
  }

  mongoose.set('strictQuery', true);

  let conn;
  try {
    conn = await tryConnect(mongoUri, 5000);
  } catch (error) {
    const isProduction = process.env.NODE_ENV === 'production';
    const localFallbackUri = process.env.LOCAL_MONGO_URI || 'mongodb://127.0.0.1:27017/it_helpdesk';

    if (!isProduction && mongoUri !== localFallbackUri) {
      console.warn(`[MongoDB] Primary connection failed (${error.message}). Falling back to local MongoDB...`);
      conn = await tryConnect(localFallbackUri, 4000);
    } else {
      throw error;
    }
  }

  console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = connectDB;

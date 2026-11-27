import { connectDB } from '../src/db/connect.js';
import { createApp } from '../src/app.js';

let appInstance = null;
let dbConnected = false;

export default async function handler(req, res) {
  if (!dbConnected) {
    await connectDB();
    dbConnected = true;
  }

  if (!appInstance) {
    appInstance = createApp();
  }

  return appInstance(req, res);
}

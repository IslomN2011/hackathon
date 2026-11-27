import serverless from 'serverless-http';
import { connectDB } from '../../src/db/connect.js';
import { createApp } from '../../src/app.js';

let cachedHandler = null;
let dbConnected = false;

export const handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;

  if (!dbConnected) {
    await connectDB();
    dbConnected = true;
  }

  if (!cachedHandler) {
    const app = createApp();
    cachedHandler = serverless(app);
  }

  return cachedHandler(event, context);
};

import os from 'node:os';
import { config } from './src/config.js';
import { connectDB } from './src/db/connect.js';
import { createApp } from './src/app.js';

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

async function main() {
  try {
    await connectDB();
    console.log("MongoDB ga muvaffaqiyatli ulandi.");
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(config.port, config.host, () => {
    const lanIps = getLanAddresses();
    console.log('');
    console.log('Karvon serveri ishga tushdi:');
    console.log(`  Local:   http://localhost:${config.port}`);
    if (lanIps.length > 0) {
      for (const ip of lanIps) {
        console.log(`  Telefon: http://${ip}:${config.port}`);
      }
    }
    console.log('');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `XATO: ${config.port}-port band. Boshqa portda ishga tushiring: PORT=3001 npm start`
      );
    } else {
      console.error('Server xatosi:', err.message);
    }
    process.exit(1);
  });
}

main();

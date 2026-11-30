require('dotenv').config();
const dns = require('dns');
try { dns.setDefaultResultOrder('ipv4first'); } catch {}
const app = require('./app');
const connectDatabase = require('./config/database');

const PORT = process.env.PORT || 5000;

async function startServer() {
  // Connect to MongoDB (non-blocking — server starts even if DB is down)
  await connectDatabase();

  app.listen(PORT, () => {
    console.log('');
    console.log('🌾 ════════════════════════════════════════');
    console.log(`🌾  PantaPariksha AI Backend`);
    console.log(`🌾  Server: http://localhost:${PORT}`);
    console.log(`🌾  Health: http://localhost:${PORT}/api/health`);
    console.log(`🌾  Mode:   ${process.env.NODE_ENV || 'development'}`);
    console.log('🌾 ════════════════════════════════════════');
    console.log('');
  });
}

startServer().catch((err) => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});

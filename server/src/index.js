import { initDatabase } from './db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;

const db = initDatabase();
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`PII Shield Compliance Server listening on http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

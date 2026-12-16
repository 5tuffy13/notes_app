import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  const app = createApp();
  await app.locals.store.init();

  app.listen(PORT, () => {
    console.log(`Notes API server listening on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

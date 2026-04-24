import { startTelemetry } from './telemetry.js';

await startTelemetry();

const [{ app }, { config }, { healthCheck }] = await Promise.all([
  import('./app.js'),
  import('./config.js'),
  import('./db.js')
]);

const start = async (): Promise<void> => {
  await healthCheck();

  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`Backend listening on http://localhost:${config.port}`);
  });
};

void start();

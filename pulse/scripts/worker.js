import "dotenv/config";
import { runScheduledWork } from "../server/scheduler.js";


const interval = Number(process.env.WORKER_INTERVAL_MS || 30000);

async function tick() {
  const result = await runScheduledWork();
  console.log(`${new Date().toISOString()} ${JSON.stringify(result)}`);
}

tick().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

setInterval(() => {
  tick().catch((error) => console.error(error));
}, interval);

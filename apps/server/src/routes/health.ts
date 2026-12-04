import { Hono } from "hono";

import { getInstanceId } from "@mediarium/core/settings";
import { createLogger } from "@mediarium/logger";

const log = createLogger("health");

const app = new Hono();

app.get("/", (c) => {
  try {
    return c.json({ status: "healthy", instanceId: getInstanceId() }, 200);
  } catch (err) {
    log.error("Health check failed:", err);
    return c.json({ status: "unhealthy" }, 503);
  }
});

export default app;

import express, { ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { env } from "./config/env";
import { connectDb } from "./config/db";
import { router } from "./routes";
import { ApiError } from "./utils/apiError";

async function bootstrap() {
  await connectDb();
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()) }));
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(rateLimit({ windowMs: 60_000, max: 300 }));

  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use("/api", router);

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof ApiError) {
      res.status(err.status).json({ error: err.message, details: err.details });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  };
  app.use(errorHandler);

  app.listen(Number(env.PORT), () => {
    console.log(`🚀 API listening on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((e) => {
  console.error("Boot failed:", e);
  process.exit(1);
});

import express, { type Express } from "express";
import cors from "cors";
import session from "express-session";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router, { webhookRouter } from "./routes/index.js";
import { logger } from "./lib/logger.js";

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET environment variable is required");
}

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed =
        origin.endsWith(".replit.dev") ||
        origin.endsWith(".replit.app") ||
        /^https?:\/\/localhost(:\d+)?$/.test(origin);
      if (allowed) return callback(null, true);
      return callback(new Error("CORS: origin not allowed"));
    },
    credentials: true,
  }),
);

// Stripe webhooks MUST be registered BEFORE express.json() to receive raw body
app.use("/api", webhookRouter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.REPLIT_DEPLOYMENT === "1",
      sameSite: process.env.REPLIT_DEPLOYMENT === "1" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  }),
);

app.use("/api", router);

export default app;

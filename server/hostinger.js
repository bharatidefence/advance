/**
 * Production entry for Hostinger Node.js:
 * serves the Vite build and the contact API from one process.
 */
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";
import { query } from "./db.js";
import contactRouter from "./routes/contact.js";
import adminRouter from "./routes/admin.js";

const here = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(here, ".env") });

const dist = join(here, "..", "dist");
const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === "production";

const allowedOrigins = String(process.env.CORS_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  if (isProd) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
  next();
});

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (!allowedOrigins.length) return cb(null, !isProd);
      return cb(null, allowedOrigins.includes(origin));
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
  }),
);
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "bharati-advance", env: isProd ? "production" : "dev" });
});

app.use("/api/contact", contactRouter);
app.use("/api/admin", adminRouter);

if (existsSync(dist)) {
  app.use(
    express.static(dist, {
      index: false,
      maxAge: isProd ? "1y" : 0,
      setHeaders(res, filePath) {
        if (filePath.endsWith(".html")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      },
    }),
  );
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(join(dist, "index.html"), (err) => {
      if (err) next(err);
    });
  });
}

async function ensureSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(190) NOT NULL,
      email VARCHAR(190) NOT NULL,
      phone VARCHAR(40) NOT NULL DEFAULT '',
      organisation VARCHAR(190) NOT NULL DEFAULT '',
      interest VARCHAR(120) NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      is_spam TINYINT(1) NOT NULL DEFAULT 0,
      spam_score INT NOT NULL DEFAULT 0,
      spam_reasons VARCHAR(500) NOT NULL DEFAULT '',
      spam_checked TINYINT(1) NOT NULL DEFAULT 0,
      INDEX idx_contact_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

async function main() {
  await ensureSchema();
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bharati Advance listening on :${PORT} (dist=${existsSync(dist)})`);
  });
}

main().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});

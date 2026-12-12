import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { query } from "./db.js";
import contactRouter from "./routes/contact.js";
import adminRouter from "./routes/admin.js";

const root = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(root, ".env") });

const PORT = Number(process.env.PORT || 8787);
const app = express();

app.set("trust proxy", 1);
const allowedOrigins = String(process.env.CORS_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const localOrigins = [
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:4173",
  "http://localhost:4173",
];

app.disable("x-powered-by");
app.use(
  cors({
    origin: [...localOrigins, ...allowedOrigins],
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
  }),
);
app.use(express.json({ limit: "32kb" }));

app.get("/", (_req, res) => {
  res.json({ ok: true, name: "Bharati Advance contact API" });
});

app.use("/api/contact", contactRouter);
app.use("/api/admin", adminRouter);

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
  app.listen(PORT, "127.0.0.1", () => {
    console.log(`Advance contact API listening on http://127.0.0.1:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start contact API:", err);
  process.exit(1);
});

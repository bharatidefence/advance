import { Router } from "express";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { query } from "../db.js";
import { limited } from "../lib/limit.js";
import { detectSpam } from "../lib/spam.js";

const router = Router();

/** @type {Map<string, number>} token → expiry ms */
const sessions = new Map();
const SESSION_MS = 12 * 60 * 60 * 1000;

const SORT_COLS = new Set([
  "created_at",
  "name",
  "email",
  "organisation",
  "interest",
  "is_read",
  "is_spam",
  "spam_score",
]);

function adminPassword() {
  return String(process.env.ADMIN_PASSWORD || "").trim();
}

function safeEqual(a, b) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function issueToken() {
  const token = randomBytes(32).toString("hex");
  sessions.set(token, Date.now() + SESSION_MS);
  return token;
}

function readToken(req) {
  const header = String(req.headers.authorization || "");
  const m = header.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  return String(req.headers["x-admin-token"] || "").trim();
}

function requireAuth(req, res, next) {
  if (!adminPassword()) {
    res.status(503).json({ error: "Admin is not configured (ADMIN_PASSWORD missing)." });
    return;
  }
  const token = readToken(req);
  const exp = token ? sessions.get(token) : null;
  if (!token || !exp || exp < Date.now()) {
    if (token) sessions.delete(token);
    res.status(401).json({ error: "Sign in required." });
    return;
  }
  sessions.set(token, Date.now() + SESSION_MS);
  req.adminToken = token;
  next();
}

function clip(value, max) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

function buildFilters(q) {
  const filter = clip(q.filter || "inbox", 20);
  const search = clip(q.q || q.search, 120);
  const interest = clip(q.interest, 120);
  const from = clip(q.from, 32);
  const to = clip(q.to, 32);

  const where = [];
  const params = {};

  if (filter === "inbox") where.push("is_spam = 0");
  else if (filter === "spam") where.push("is_spam = 1");
  else if (filter === "unread") where.push("is_spam = 0 AND is_read = 0");
  else if (filter === "read") where.push("is_spam = 0 AND is_read = 1");
  // filter === "all" → no status clause

  if (search) {
    where.push(
      `(name LIKE :search OR email LIKE :search OR phone LIKE :search OR organisation LIKE :search OR interest LIKE :search OR message LIKE :search)`,
    );
    params.search = `%${search}%`;
  }
  if (interest) {
    where.push("interest = :interest");
    params.interest = interest;
  }
  if (from && /^\d{4}-\d{2}-\d{2}/.test(from)) {
    where.push("created_at >= :fromAt");
    params.fromAt = `${from.slice(0, 10)} 00:00:00`;
  }
  if (to && /^\d{4}-\d{2}-\d{2}/.test(to)) {
    where.push("created_at <= :toAt");
    params.toAt = `${to.slice(0, 10)} 23:59:59`;
  }

  return {
    whereSql: where.length ? where.join(" AND ") : "1=1",
    params,
    filter,
    search,
    interest,
    from,
    to,
  };
}

function parseSort(q) {
  const sort = SORT_COLS.has(String(q.sort)) ? String(q.sort) : "created_at";
  const dir = String(q.dir).toLowerCase() === "asc" ? "ASC" : "DESC";
  return { sort, dir };
}

router.post("/login", (req, res) => {
  const expected = adminPassword();
  if (!expected) {
    res.status(503).json({ error: "Admin is not configured yet." });
    return;
  }

  const key = String(req.ip || req.socket?.remoteAddress || "unknown");
  if (limited(`admin-login:${key}`, 30, 15 * 60 * 1000)) {
    res.status(429).json({ error: "Too many attempts. Try again in a few minutes." });
    return;
  }

  const password = String(req.body?.password ?? "");
  if (!password || !safeEqual(password, expected)) {
    res.status(401).json({ error: "Wrong password." });
    return;
  }

  res.json({ ok: true, token: issueToken(), expiresInMs: SESSION_MS });
});

router.post("/logout", (req, res) => {
  const token = readToken(req);
  if (token) sessions.delete(token);
  res.json({ ok: true });
});

router.get("/session", requireAuth, (_req, res) => {
  res.json({ ok: true });
});

router.get("/suggest", requireAuth, async (req, res) => {
  const search = clip(req.query.q, 80);
  if (search.length < 2) {
    res.json({ ok: true, suggestions: [] });
    return;
  }
  try {
    const rows = await query(
      `SELECT DISTINCT name AS value, 'name' AS kind FROM contact_messages WHERE name LIKE :q
       UNION
       SELECT DISTINCT email, 'email' FROM contact_messages WHERE email LIKE :q
       UNION
       SELECT DISTINCT organisation, 'organisation' FROM contact_messages WHERE organisation LIKE :q AND organisation <> ''
       UNION
       SELECT DISTINCT interest, 'interest' FROM contact_messages WHERE interest LIKE :q
       LIMIT 12`,
      { q: `%${search}%` },
    );
    res.json({ ok: true, suggestions: rows });
  } catch (err) {
    console.error("[admin/suggest]", err);
    res.status(500).json({ error: "Could not load suggestions." });
  }
});

router.get("/messages", requireAuth, async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(5, Number(req.query.pageSize) || 20));
  const offset = (page - 1) * pageSize;
  const { whereSql, params } = buildFilters(req.query);
  const { sort, dir } = parseSort(req.query);

  try {
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM contact_messages WHERE ${whereSql}`,
      params,
    );
    const total = Number(countRows[0]?.total || 0);

    const rows = await query(
      `SELECT id, name, email, phone, organisation, interest, message,
              created_at, is_read, is_spam, spam_score, spam_reasons
         FROM contact_messages
        WHERE ${whereSql}
        ORDER BY ${sort} ${dir}, id DESC
        LIMIT ${pageSize} OFFSET ${offset}`,
      params,
    );

    const counts = await query(
      `SELECT
         COALESCE(SUM(is_spam = 0), 0) AS inbox,
         COALESCE(SUM(is_spam = 0 AND is_read = 0), 0) AS unread,
         COALESCE(SUM(is_spam = 1), 0) AS spam,
         COUNT(*) AS total
       FROM contact_messages`,
    );

    const interests = await query(
      `SELECT DISTINCT interest FROM contact_messages
        WHERE interest <> '' ORDER BY interest ASC LIMIT 40`,
    );

    res.json({
      ok: true,
      messages: rows,
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      counts: counts[0] || { inbox: 0, unread: 0, spam: 0, total: 0 },
      interests: interests.map((r) => r.interest),
    });
  } catch (err) {
    console.error("[admin/messages]", err);
    res.status(500).json({ error: "Could not load messages." });
  }
});

router.get("/messages.csv", requireAuth, async (req, res) => {
  const { whereSql, params } = buildFilters(req.query);
  const { sort, dir } = parseSort(req.query);

  try {
    const rows = await query(
      `SELECT id, name, email, phone, organisation, interest, message,
              created_at, is_read, is_spam, spam_score, spam_reasons
         FROM contact_messages
        WHERE ${whereSql}
        ORDER BY ${sort} ${dir}, id DESC
        LIMIT 5000`,
      params,
    );

    const header = [
      "id",
      "name",
      "email",
      "phone",
      "organisation",
      "interest",
      "message",
      "created_at",
      "is_read",
      "is_spam",
      "spam_score",
      "spam_reasons",
    ];

    const esc = (v) => {
      const s = v == null ? "" : String(v);
      if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    const lines = [header.join(",")];
    for (const row of rows) {
      lines.push(
        header
          .map((k) => {
            const v = row[k];
            if (v instanceof Date) return esc(v.toISOString());
            return esc(v);
          })
          .join(","),
      );
    }

    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="contact-messages-${stamp}.csv"`);
    res.send(`\uFEFF${lines.join("\n")}`);
  } catch (err) {
    console.error("[admin/csv]", err);
    res.status(500).json({ error: "Could not export CSV." });
  }
});

router.post("/messages/:id/read", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id < 1) {
    res.status(400).json({ error: "Invalid id." });
    return;
  }
  const isRead = req.body?.is_read === false || req.body?.is_read === 0 ? 0 : 1;
  try {
    await query(`UPDATE contact_messages SET is_read = :isRead WHERE id = :id`, {
      id,
      isRead,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("[admin/read]", err);
    res.status(500).json({ error: "Could not update message." });
  }
});

router.post("/messages/:id/spam", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id < 1) {
    res.status(400).json({ error: "Invalid id." });
    return;
  }
  const isSpam = req.body?.is_spam === false || req.body?.is_spam === 0 ? 0 : 1;
  try {
    await query(`UPDATE contact_messages SET is_spam = :isSpam WHERE id = :id`, {
      id,
      isSpam,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("[admin/spam]", err);
    res.status(500).json({ error: "Could not update message." });
  }
});

router.delete("/messages/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id < 1) {
    res.status(400).json({ error: "Invalid id." });
    return;
  }
  try {
    await query(`DELETE FROM contact_messages WHERE id = :id`, { id });
    res.json({ ok: true });
  } catch (err) {
    console.error("[admin/delete]", err);
    res.status(500).json({ error: "Could not delete message." });
  }
});

router.post("/messages/bulk-delete", requireAuth, async (req, res) => {
  const raw = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const ids = [...new Set(raw.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0))].slice(
    0,
    500,
  );
  if (!ids.length) {
    res.status(400).json({ error: "No messages selected." });
    return;
  }
  try {
    const placeholders = ids.map((_, i) => `:id${i}`).join(",");
    const params = Object.fromEntries(ids.map((id, i) => [`id${i}`, id]));
    await query(`DELETE FROM contact_messages WHERE id IN (${placeholders})`, params);
    res.json({ ok: true, deleted: ids.length });
  } catch (err) {
    console.error("[admin/bulk-delete]", err);
    res.status(500).json({ error: "Could not delete messages." });
  }
});

router.post("/messages/rescan-spam", requireAuth, async (req, res) => {
  const raw = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const ids = [...new Set(raw.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0))].slice(
    0,
    500,
  );
  try {
    const rows = ids.length
      ? await query(
          `SELECT id, name, email, phone, organisation, message FROM contact_messages
            WHERE id IN (${ids.map((_, i) => `:id${i}`).join(",")})`,
          Object.fromEntries(ids.map((id, i) => [`id${i}`, id])),
        )
      : await query(
          `SELECT id, name, email, phone, organisation, message FROM contact_messages
            ORDER BY created_at DESC LIMIT 500`,
        );

    let flagged = 0;
    let cleared = 0;
    for (const row of rows) {
      const verdict = detectSpam({
        name: row.name,
        email: row.email,
        phone: row.phone,
        organisation: row.organisation,
        message: row.message,
      });
      await query(
        `UPDATE contact_messages
            SET is_spam = :spam, spam_score = :score, spam_reasons = :reasons, spam_checked = 1
          WHERE id = :id`,
        {
          id: row.id,
          spam: verdict.spam ? 1 : 0,
          score: verdict.score,
          reasons: verdict.reasons.join(" · ").slice(0, 500),
        },
      );
      if (verdict.spam) flagged += 1;
      else cleared += 1;
    }
    res.json({ ok: true, scanned: rows.length, flagged, cleared });
  } catch (err) {
    console.error("[admin/rescan]", err);
    res.status(500).json({ error: "Could not rescan spam." });
  }
});

export default router;

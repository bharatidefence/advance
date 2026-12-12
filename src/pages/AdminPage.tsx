import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { company } from "../data/content";
import styles from "./AdminPage.module.css";

type Message = {
  id: number;
  name: string;
  email: string;
  phone: string;
  organisation: string;
  interest: string;
  message: string;
  created_at: string;
  is_read: number;
  is_spam: number;
  spam_score: number;
  spam_reasons: string;
};

type Counts = { inbox: number; unread: number; spam: number; total: number };

type Suggest = { value: string; kind: string };

const TOKEN_KEY = "ba_admin_token";
const FILTERS = [
  { id: "inbox", label: "Inbox" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
  { id: "spam", label: "Spam" },
  { id: "all", label: "All" },
] as const;

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

function formatWhen(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function AdminPage() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("inbox");
  const [search, setSearch] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [interest, setInterest] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("created_at");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  const [messages, setMessages] = useState<Message[]>([]);
  const [counts, setCounts] = useState<Counts>({ inbox: 0, unread: 0, spam: 0, total: 0 });
  const [interests, setInterests] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [suggestions, setSuggestions] = useState<Suggest[]>([]);
  const suggestBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = "Admin — Contact inbox";
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(search.trim()), 280);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [filter, debouncedQ, interest, from, to, sort, dir]);

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set("filter", filter);
    p.set("page", String(page));
    p.set("pageSize", String(pageSize));
    p.set("sort", sort);
    p.set("dir", dir);
    if (debouncedQ) p.set("q", debouncedQ);
    if (interest) p.set("interest", interest);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    return p.toString();
  }, [filter, page, pageSize, sort, dir, debouncedQ, interest, from, to]);

  const logout = useCallback(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) {
      void fetch("/api/admin/logout", {
        method: "POST",
        headers: authHeaders(t),
      });
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setMessages([]);
    setSelectedId(null);
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/messages?${queryString}`, {
        headers: authHeaders(token),
      });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setMessages(data.messages || []);
      setCounts(data.counts || { inbox: 0, unread: 0, spam: 0, total: 0 });
      setInterests(data.interests || []);
      setTotal(Number(data.total) || 0);
      setTotalPages(Number(data.totalPages) || 1);
      setSelectedId((cur) => {
        if (cur && (data.messages || []).some((m: Message) => m.id === cur)) return cur;
        return data.messages?.[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [token, queryString, logout]);

  useEffect(() => {
    if (!token) return;
    void fetch("/api/admin/session", { headers: authHeaders(token) }).then((res) => {
      if (res.status === 401) logout();
      else void load();
    });
  }, [token, load, logout]);

  useEffect(() => {
    if (!token || debouncedQ.length < 2) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    void fetch(`/api/admin/suggest?q=${encodeURIComponent(debouncedQ)}`, {
      headers: authHeaders(token),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((data) => setSuggestions(data.suggestions || []))
      .catch(() => {});
    return () => ctrl.abort();
  }, [token, debouncedQ]);

  const onLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setPassword("");
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const selected = messages.find((m) => m.id === selectedId) || null;

  const patchMessage = async (id: number, path: "read" | "spam", body: object) => {
    if (!token) return;
    const res = await fetch(`/api/admin/messages/${id}/${path}`, {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(body),
    });
    if (res.status === 401) {
      logout();
      return;
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Update failed");
      return;
    }
    await load();
  };

  const downloadCsv = () => {
    if (!token) return;
    const url = `/api/admin/messages.csv?${queryString}`;
    void fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error("Export failed");
        const blob = await res.blob();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `contact-messages-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      })
      .catch(() => setError("Could not download CSV"));
  };

  if (!token) {
    return (
      <div className={styles.loginPage}>
        <div className={styles.loginAtmosphere} aria-hidden="true">
          <img
            className={styles.loginPhoto}
            src="/images/platform-t72.jpg"
            alt=""
            decoding="async"
          />
          <div className={styles.loginShade} />
          <div className={styles.loginGrid} />
        </div>

        <header className={styles.loginTop}>
          <Link to="/" className={styles.loginBrand}>
            <img src="/logo.png" alt="" width={36} height={36} />
            <span>
              <strong>{company.name}</strong>
              <small>{company.product} · secure access</small>
            </span>
          </Link>
          <Link to="/" className={styles.loginBack}>
            Back to site
          </Link>
        </header>

        <main className={styles.loginMain}>
          <div className={styles.loginIntro}>
            <p className={styles.loginEyebrow}>
              <ShieldCheck size={14} aria-hidden="true" /> Restricted
            </p>
            <h1 className={styles.loginProduct}>{company.product}</h1>
            <p className={styles.loginTagline}>
              Contact operations inbox for Bharati Advance. Authorised personnel only.
            </p>
          </div>

          <form className={styles.loginForm} onSubmit={onLogin} noValidate>
            <div className={styles.loginFormHead}>
              <Lock size={18} aria-hidden="true" />
              <div>
                <h2>Sign in</h2>
                <p>Enter the admin password to open the lead inbox.</p>
              </div>
            </div>

            {loginError ? (
              <p className={styles.loginError} role="alert">
                {loginError}
              </p>
            ) : null}

            <div className={styles.loginField}>
              <label htmlFor="admin-pass">Password</label>
              <div className={styles.loginInputWrap}>
                <input
                  id="admin-pass"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  autoFocus
                />
                <button
                  type="button"
                  className={styles.loginReveal}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button className={styles.loginSubmit} type="submit" disabled={loggingIn || !password}>
              {loggingIn ? "Verifying…" : "Enter inbox"}
            </button>

            <p className={styles.loginFoot}>
              Sessions expire after 12 hours of inactivity. Do not share this link publicly.
            </p>
          </form>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.brand}>
          <div>
            <h1>Contact inbox</h1>
            <p style={{ margin: "0.25rem 0 0", color: "var(--color-muted)", fontSize: "0.9rem" }}>
              {counts.unread} unread · {counts.inbox} inbox · {counts.spam} spam
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <Link to="/">← Site</Link>
            <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={logout}>
              Sign out
            </button>
          </div>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.tabs}>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`${styles.tab} ${filter === f.id ? styles.tabActive : ""}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
                {f.id === "unread" ? ` (${counts.unread})` : ""}
              </button>
            ))}
          </div>
          <button type="button" className={styles.btn} onClick={downloadCsv}>
            Download CSV
          </button>
        </div>

        <div className={styles.panel} style={{ padding: "1rem", marginBottom: "1rem" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "0.75rem",
            }}
          >
            <div className={styles.field} style={{ margin: 0, position: "relative" }} ref={suggestBox}>
              <label htmlFor="admin-search">Search</label>
              <input
                id="admin-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, email, org…"
                autoComplete="off"
              />
              {suggestions.length > 0 ? (
                <ul
                  style={{
                    listStyle: "none",
                    margin: "0.25rem 0 0",
                    padding: "0.35rem",
                    position: "absolute",
                    zIndex: 5,
                    left: 0,
                    right: 0,
                    background: "#fff",
                    border: "1px solid var(--color-line)",
                    borderRadius: "0.5rem",
                    maxHeight: "12rem",
                    overflow: "auto",
                  }}
                >
                  {suggestions.map((s) => (
                    <li key={`${s.kind}-${s.value}`}>
                      <button
                        type="button"
                        style={{
                          width: "100%",
                          textAlign: "left",
                          border: 0,
                          background: "transparent",
                          padding: "0.45rem 0.5rem",
                          cursor: "pointer",
                          font: "inherit",
                        }}
                        onClick={() => {
                          setSearch(s.value);
                          setSuggestions([]);
                        }}
                      >
                        <strong>{s.value}</strong>
                        <span style={{ color: "var(--color-muted)", marginLeft: "0.4rem" }}>
                          {s.kind}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div className={styles.field} style={{ margin: 0 }}>
              <label htmlFor="admin-interest">Interest</label>
              <select
                id="admin-interest"
                value={interest}
                onChange={(e) => setInterest(e.target.value)}
                style={{ height: "2.75rem", borderRadius: "0.5rem", border: "1px solid var(--color-line)", padding: "0 0.6rem", font: "inherit" }}
              >
                <option value="">All interests</option>
                {interests.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field} style={{ margin: 0 }}>
              <label htmlFor="admin-from">From</label>
              <input id="admin-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className={styles.field} style={{ margin: 0 }}>
              <label htmlFor="admin-to">To</label>
              <input id="admin-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className={styles.field} style={{ margin: 0 }}>
              <label htmlFor="admin-sort">Sort</label>
              <select
                id="admin-sort"
                value={`${sort}:${dir}`}
                onChange={(e) => {
                  const [s, d] = e.target.value.split(":");
                  setSort(s);
                  setDir((d as "asc" | "desc") || "desc");
                }}
                style={{ height: "2.75rem", borderRadius: "0.5rem", border: "1px solid var(--color-line)", padding: "0 0.6rem", font: "inherit" }}
              >
                <option value="created_at:desc">Newest first</option>
                <option value="created_at:asc">Oldest first</option>
                <option value="name:asc">Name A–Z</option>
                <option value="name:desc">Name Z–A</option>
                <option value="email:asc">Email A–Z</option>
                <option value="organisation:asc">Organisation A–Z</option>
                <option value="spam_score:desc">Spam score high</option>
              </select>
            </div>
          </div>
        </div>

        {error ? <p className={styles.error}>{error}</p> : null}

        <div className={styles.layout}>
          <div className={`${styles.panel} ${styles.list}`}>
            {loading && messages.length === 0 ? (
              <p className={styles.listEmpty}>Loading…</p>
            ) : messages.length === 0 ? (
              <p className={styles.listEmpty}>No messages match these filters.</p>
            ) : (
              messages.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`${styles.row} ${selectedId === m.id ? styles.rowActive : ""} ${
                    !m.is_read ? styles.rowUnread : ""
                  }`}
                  onClick={() => {
                    setSelectedId(m.id);
                    if (!m.is_read) void patchMessage(m.id, "read", { is_read: 1 });
                  }}
                >
                  <span className={styles.rowTop}>
                    <span className={styles.rowName}>{m.name}</span>
                    <span className={styles.rowMeta}>{formatWhen(m.created_at)}</span>
                  </span>
                  <span className={styles.rowMeta}>
                    {m.email}
                    {m.is_spam ? (
                      <span className={`${styles.badge} ${styles.badgeSpam}`} style={{ marginLeft: "0.4rem" }}>
                        spam
                      </span>
                    ) : null}
                  </span>
                  <span className={styles.rowPreview}>{m.message}</span>
                </button>
              ))
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.75rem",
                borderTop: "1px solid var(--color-line)",
              }}
            >
              <span className={styles.rowMeta}>
                Page {page} / {totalPages} · {total} rows
              </span>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnGhost}`}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnGhost}`}
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>

          <div className={`${styles.panel} ${styles.detail}`}>
            {!selected ? (
              <p className={styles.detailEmpty}>Select a message</p>
            ) : (
              <>
                <h2>{selected.name}</h2>
                <span className={styles.badge}>{selected.interest || "General"}</span>
                <dl className={styles.detailGrid}>
                  <div>
                    <dt>Email</dt>
                    <dd>
                      <a href={`mailto:${selected.email}`}>{selected.email}</a>
                    </dd>
                  </div>
                  {selected.phone ? (
                    <div>
                      <dt>Phone</dt>
                      <dd>
                        <a href={`tel:${selected.phone}`}>{selected.phone}</a>
                      </dd>
                    </div>
                  ) : null}
                  {selected.organisation ? (
                    <div>
                      <dt>Organisation</dt>
                      <dd>{selected.organisation}</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt>Received</dt>
                    <dd>{formatWhen(selected.created_at)}</dd>
                  </div>
                  {selected.is_spam ? (
                    <div>
                      <dt>Spam</dt>
                      <dd>
                        score {selected.spam_score}
                        {selected.spam_reasons ? ` — ${selected.spam_reasons}` : ""}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <div className={styles.messageBody}>{selected.message}</div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnGhost}`}
                    onClick={() =>
                      void patchMessage(selected.id, "read", { is_read: selected.is_read ? 0 : 1 })
                    }
                  >
                    Mark {selected.is_read ? "unread" : "read"}
                  </button>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnGhost}`}
                    onClick={() =>
                      void patchMessage(selected.id, "spam", { is_spam: selected.is_spam ? 0 : 1 })
                    }
                  >
                    {selected.is_spam ? "Not spam" : "Mark spam"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

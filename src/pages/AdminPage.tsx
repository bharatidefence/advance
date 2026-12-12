import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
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
type Section = "inbox" | "spam";

const TOKEN_KEY = "ba_admin_token";

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

function formatWhen(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function AdminPage() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [section, setSection] = useState<Section>("inbox");
  const [filter, setFilter] = useState("inbox");
  const [search, setSearch] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [interest, setInterest] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("created_at");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [messages, setMessages] = useState<Message[]>([]);
  const [counts, setCounts] = useState<Counts>({ inbox: 0, unread: 0, spam: 0, total: 0 });
  const [interests, setInterests] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [suggestions, setSuggestions] = useState<Suggest[]>([]);
  const suggestBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = token
      ? section === "spam"
        ? "Spam — Admin"
        : "Inbox — Admin"
      : "Admin — Sign in";
  }, [section, token]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(search.trim()), 280);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
    setChecked(new Set());
  }, [filter, debouncedQ, interest, from, to, sort, dir, section]);

  const goSection = (next: Section) => {
    setSection(next);
    setFilter(next === "spam" ? "spam" : "inbox");
  };

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set("filter", section === "spam" ? "spam" : filter);
    p.set("page", String(page));
    p.set("pageSize", String(pageSize));
    p.set("sort", sort);
    p.set("dir", dir);
    if (debouncedQ) p.set("q", debouncedQ);
    if (interest) p.set("interest", interest);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    return p.toString();
  }, [section, filter, page, pageSize, sort, dir, debouncedQ, interest, from, to]);

  const logout = useCallback(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) void fetch("/api/admin/logout", { method: "POST", headers: authHeaders(t) });
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setMessages([]);
    setSelectedId(null);
    setChecked(new Set());
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/messages?${queryString}`, { headers: authHeaders(token) });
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
      setChecked(new Set());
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error ||
            (res.status === 429
              ? "Too many attempts. Wait a minute and try again."
              : res.status === 401
                ? "Wrong password."
                : `Sign in failed (${res.status})`),
        );
      }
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
  const allChecked = messages.length > 0 && messages.every((m) => checked.has(m.id));

  const toggleCheck = (id: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allChecked) setChecked(new Set());
    else setChecked(new Set(messages.map((m) => m.id)));
  };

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

  const deleteIds = async (ids: number[]) => {
    if (!token || !ids.length) return;
    if (!window.confirm(`Delete ${ids.length} message${ids.length === 1 ? "" : "s"}? This cannot be undone.`)) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res =
        ids.length === 1
          ? await fetch(`/api/admin/messages/${ids[0]}`, {
              method: "DELETE",
              headers: authHeaders(token),
            })
          : await fetch("/api/admin/messages/bulk-delete", {
              method: "POST",
              headers: authHeaders(token),
              body: JSON.stringify({ ids }),
            });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  const rescanSpam = async (ids?: number[]) => {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/messages/rescan-spam", {
        method: "POST",
        headers: authHeaders(token),
        body: JSON.stringify(ids?.length ? { ids } : {}),
      });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Rescan failed");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rescan failed");
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = () => {
    if (!token) return;
    void fetch(`/api/admin/messages.csv?${queryString}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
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
        <div className={styles.loginShell}>
          <Link to="/" className={styles.loginLogo}>
            <img src="/logo.png" alt="" width={40} height={40} />
            <span>{company.name}</span>
          </Link>

          <form className={styles.loginForm} onSubmit={onLogin}>
            <h1>Admin</h1>
            <p className={styles.loginLead}>Sign in to manage contact form leads.</p>

            {loginError ? (
              <p className={styles.loginError} role="alert">
                {loginError}
              </p>
            ) : null}

            <label className={styles.loginLabel} htmlFor="admin-pass">
              Password
            </label>
            <div className={styles.loginInputWrap}>
              <input
                id="admin-pass"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
              />
              <button
                type="button"
                className={styles.loginReveal}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <button className={styles.loginSubmit} type="submit" disabled={loggingIn || !password}>
              {loggingIn ? "Signing in…" : "Sign in"}
            </button>

            <Link to="/" className={styles.loginBack}>
              Back to site
            </Link>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.brand}>
          <div>
            <h1>{section === "spam" ? "Spam" : "Inbox"}</h1>
            <p className={styles.brandMeta}>
              {counts.unread} unread · {counts.inbox} inbox · {counts.spam} spam
            </p>
          </div>
          <div className={styles.brandActions}>
            <Link to="/">Site</Link>
            <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={logout}>
              Sign out
            </button>
          </div>
        </div>

        <div className={styles.sectionSwitch}>
          <button
            type="button"
            className={section === "inbox" ? styles.sectionActive : undefined}
            onClick={() => goSection("inbox")}
          >
            Inbox ({counts.inbox})
          </button>
          <button
            type="button"
            className={section === "spam" ? styles.sectionActive : undefined}
            onClick={() => goSection("spam")}
          >
            Spam ({counts.spam})
          </button>
        </div>

        <div className={styles.toolbar}>
          {section === "inbox" ? (
            <div className={styles.tabs}>
              {[
                { id: "inbox", label: "All leads" },
                { id: "unread", label: `Unread (${counts.unread})` },
                { id: "read", label: "Read" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`${styles.tab} ${filter === f.id ? styles.tabActive : ""}`}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          ) : (
            <p className={styles.spamHint}>
              Auto-flagged submissions. Rescan runs the spam detector again.
            </p>
          )}
          <div className={styles.toolbarRight}>
            <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={downloadCsv}>
              CSV
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnGhost}`}
              disabled={busy}
              onClick={() => void rescanSpam(checked.size ? [...checked] : undefined)}
            >
              {checked.size ? `Rescan selected (${checked.size})` : "Rescan spam"}
            </button>
          </div>
        </div>

        <div className={`${styles.panel} ${styles.filters}`}>
          <div className={styles.filterGrid}>
            <div className={styles.field} ref={suggestBox}>
              <label htmlFor="admin-search">Search</label>
              <input
                id="admin-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, email, org…"
                autoComplete="off"
              />
              {suggestions.length > 0 ? (
                <ul className={styles.suggestList}>
                  {suggestions.map((s) => (
                    <li key={`${s.kind}-${s.value}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearch(s.value);
                          setSuggestions([]);
                        }}
                      >
                        <strong>{s.value}</strong>
                        <span>{s.kind}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div className={styles.field}>
              <label htmlFor="admin-interest">Interest</label>
              <select id="admin-interest" value={interest} onChange={(e) => setInterest(e.target.value)}>
                <option value="">All</option>
                {interests.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="admin-from">From</label>
              <input id="admin-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className={styles.field}>
              <label htmlFor="admin-to">To</label>
              <input id="admin-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className={styles.field}>
              <label htmlFor="admin-sort">Sort</label>
              <select
                id="admin-sort"
                value={`${sort}:${dir}`}
                onChange={(e) => {
                  const [s, d] = e.target.value.split(":");
                  setSort(s);
                  setDir((d as "asc" | "desc") || "desc");
                }}
              >
                <option value="created_at:desc">Newest</option>
                <option value="created_at:asc">Oldest</option>
                <option value="name:asc">Name A–Z</option>
                <option value="email:asc">Email A–Z</option>
                <option value="spam_score:desc">Spam score</option>
              </select>
            </div>
          </div>
        </div>

        <div className={styles.bulkBar}>
          <label className={styles.checkLabel}>
            <input type="checkbox" checked={allChecked} onChange={toggleSelectAll} />
            Select all on page
          </label>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnDanger}`}
            disabled={busy || checked.size === 0}
            onClick={() => void deleteIds([...checked])}
          >
            Delete selected ({checked.size})
          </button>
        </div>

        {error ? <p className={styles.error}>{error}</p> : null}

        <div className={styles.layout}>
          <div className={`${styles.panel} ${styles.list}`}>
            {loading && messages.length === 0 ? (
              <p className={styles.listEmpty}>Loading…</p>
            ) : messages.length === 0 ? (
              <p className={styles.listEmpty}>No messages here.</p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`${styles.row} ${selectedId === m.id ? styles.rowActive : ""} ${
                    !m.is_read ? styles.rowUnread : ""
                  }`}
                >
                  <label className={styles.rowCheck} onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={checked.has(m.id)}
                      onChange={() => toggleCheck(m.id)}
                    />
                  </label>
                  <button
                    type="button"
                    className={styles.rowBody}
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
                      {m.is_spam ? <span className={`${styles.badge} ${styles.badgeSpam}`}>spam</span> : null}
                    </span>
                    <span className={styles.rowPreview}>{m.message}</span>
                  </button>
                </div>
              ))
            )}
            <div className={styles.pager}>
              <span className={styles.rowMeta}>
                Page {page} / {totalPages} · {total}
              </span>
              <div className={styles.pagerBtns}>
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
                  {(selected.is_spam || selected.spam_score > 0) && (
                    <div>
                      <dt>Spam score</dt>
                      <dd>
                        {selected.spam_score}
                        {selected.spam_reasons ? ` — ${selected.spam_reasons}` : ""}
                      </dd>
                    </div>
                  )}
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
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnDanger}`}
                    disabled={busy}
                    onClick={() => void deleteIds([selected.id])}
                  >
                    Delete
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

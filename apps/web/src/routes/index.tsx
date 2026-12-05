import type { Item } from "@repo/shared";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { type CSSProperties, useState } from "react";
import { getOverview } from "../server/api";

export const Route = createFileRoute("/")({
  loader: () => getOverview(),
  component: Home,
});

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const dateFmt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

function timeAgo(iso: string, now: number) {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** Stable hue per item so avatars keep their colour between renders. */
function hue(id: number) {
  return (id * 47) % 360;
}

function Home() {
  const { items, api, generatedAt } = Route.useLoaderData();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const now = new Date(generatedAt).getTime();

  const latest = items[0];
  const oldest = items.at(-1);
  const today = items.filter((i) => now - new Date(i.createdAt).getTime() < 86_400_000).length;

  async function refresh() {
    setRefreshing(true);
    try {
      await router.invalidate();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="page">
      <header className="topbar">
        <span className="brand">
          <span className="brand-mark" aria-hidden="true" />
          learn-monorepo
        </span>
        <button type="button" className="ghost-button" onClick={refresh} disabled={refreshing}>
          <span className={refreshing ? "spin" : undefined} aria-hidden="true">
            ↻
          </span>
          {refreshing ? "Refreshing" : "Refresh"}
        </button>
      </header>

      <main className="bento">
        <section className="tile tile-hero">
          <p className="eyebrow">Client</p>
          <h1>
            Everything in the collection,
            <br />
            <span className="gradient-text">at a glance.</span>
          </h1>
          <p className="lede">
            A live view of every item stored in the API. New items added from the dashboard appear
            here the next time the page loads.
          </p>
          <div className="hero-footer">
            <span className="pill">
              <strong>{items.length}</strong> {items.length === 1 ? "item" : "items"}
            </span>
            {today > 0 && <span className="pill pill-accent">+{today} today</span>}
          </div>
        </section>

        <section className="tile tile-count">
          <p className="tile-label">Total items</p>
          <p className="big-number">{items.length.toLocaleString("en")}</p>
          <p className="muted small">stored in PostgreSQL</p>
        </section>

        <section className={`tile tile-status ${api.ok ? "is-ok" : "is-down"}`}>
          <p className="tile-label">API status</p>
          <p className="status-line">
            <span className="status-dot" aria-hidden="true" />
            {api.ok ? "Operational" : "Unavailable"}
          </p>
          <p className="muted small">
            {api.latencyMs === null ? "No response" : `${api.latencyMs} ms round trip`}
          </p>
        </section>

        <section className="tile tile-latest">
          <p className="tile-label">Latest addition</p>
          {latest ? (
            <div className="latest">
              <Avatar item={latest} large />
              <div className="latest-text">
                <p className="latest-name">{latest.name}</p>
                <p className="muted small" suppressHydrationWarning>
                  Added {timeAgo(latest.createdAt, now)}
                </p>
              </div>
            </div>
          ) : (
            <p className="muted">Nothing yet. Add the first item from the dashboard.</p>
          )}
        </section>

        <section className="tile tile-list">
          <div className="tile-head">
            <p className="tile-label">All items</p>
            <span className="muted small">newest first</span>
          </div>
          {items.length === 0 ? (
            <div className="empty">
              <p className="empty-icon" aria-hidden="true">
                ◇
              </p>
              <p>No items yet</p>
              <p className="muted small">Items created in the dashboard show up here.</p>
            </div>
          ) : (
            <ul className="item-list">
              {items.map((item) => (
                <li key={item.id}>
                  <Avatar item={item} />
                  <span className="item-name">{item.name}</span>
                  <time className="muted small" dateTime={item.createdAt} suppressHydrationWarning>
                    {timeAgo(item.createdAt, now)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="tile tile-stack">
          <div>
            <p className="tile-label">Built with</p>
            <ul className="chips chips-spaced">
              <li>Bun</li>
              <li>TanStack Start</li>
              <li>React 19</li>
              <li>PostgreSQL</li>
            </ul>
          </div>
          <p className="muted small">3 apps · 1 repo · 1 runtime</p>
        </section>

        <section className="tile tile-since">
          <p className="tile-label">Collecting since</p>
          <p className="since-date">{oldest ? dateFmt.format(new Date(oldest.createdAt)) : "—"}</p>
          <p className="muted small">date of the first item</p>
        </section>
      </main>
    </div>
  );
}

function Avatar({ item, large = false }: { item: Item; large?: boolean }) {
  return (
    <span
      className={large ? "avatar avatar-lg" : "avatar"}
      style={{ "--h": hue(item.id) } as CSSProperties}
      aria-hidden="true"
    >
      {initials(item.name)}
    </span>
  );
}

"use client";

import { useMemo, useState, useTransition } from "react";
import { saveDashboardLayout } from "@/lib/actions/crm";
import { DEFAULT_WIDGETS } from "@/lib/constants";
import { Card, StatCard } from "@/components/ui";

type Stats = {
  totalLeads: number;
  newLeadsWeek: number;
  activeDeals: number;
  dealsWon: number;
  dealsLost: number;
  pipelineValue: string;
  expectedRevenue: string;
  overdueTasks: number;
  upcomingMeetings: number;
  conversionRate: string;
  followUpsToday: number;
};

type ActivityItem = { id: string; title: string; when: string; type: string };
type SourceItem = { source: string; count: number };
type StageItem = { name: string; count: number; value: number; color: string };
type MonthItem = { label: string; value: number };

const CHART_BLUES = [
  "#0F6BFF",
  "#1976FF",
  "#1D5FD1",
  "#2A6FCB",
  "#2457A8",
  "#1F4E8C",
];

const SOURCE_COLORS = [
  "#0F6BFF",
  "#7C3AED",
  "#06B6D4",
  "#10B981",
  "#F59E0B",
  "#1D5FD1",
];

function formatShortGbp(value: number) {
  if (value === 0) return "£0";
  if (value >= 1000) return `£${Math.round(value / 1000)}k`;
  return `£${Math.round(value)}`;
}

export function WidgetBoard({
  initialWidgets,
  stats,
  activities,
  sources,
  stages,
  months,
}: {
  initialWidgets: string[];
  stats: Stats;
  activities: ActivityItem[];
  sources: SourceItem[];
  stages: StageItem[];
  months: MonthItem[];
}) {
  const [widgets, setWidgets] = useState(
    initialWidgets.length ? initialWidgets : [...DEFAULT_WIDGETS],
  );
  const [edit, setEdit] = useState(false);
  const [, startTransition] = useTransition();

  const maxStage = Math.max(...stages.map((s) => s.value), 1);
  const maxMonth = Math.max(...months.map((m) => m.value), 0);
  const maxSource = Math.max(...sources.map((s) => s.count), 1);
  const hasRevenue = months.some((m) => m.value > 0);
  const chartMax = maxMonth > 0 ? maxMonth : 1;
  const barMaxPx = 132;

  // Darker-blue KPI palette only (electric / royal / medium / navy) — no off-white cards.
  const metricMap: Record<
    string,
    {
      label: string;
      value: string;
      hint?: string;
      tone?: "electric" | "royal" | "navy" | "medium";
    }
  > = useMemo(
    () => ({
      total_leads: {
        label: "Total leads",
        value: String(stats.totalLeads),
        tone: "electric",
      },
      new_leads_week: {
        label: "New leads this week",
        value: String(stats.newLeadsWeek),
        tone: "royal",
      },
      active_deals: {
        label: "Active deals",
        value: String(stats.activeDeals),
        tone: "medium",
      },
      deals_won: {
        label: "Deals won",
        value: String(stats.dealsWon),
        tone: "electric",
      },
      deals_lost: {
        label: "Deals lost",
        value: String(stats.dealsLost),
        tone: "navy",
      },
      pipeline_value: {
        label: "Pipeline value",
        value: stats.pipelineValue,
        tone: "royal",
      },
      expected_revenue: {
        label: "Expected revenue",
        value: stats.expectedRevenue,
        hint: "Probability-weighted estimate",
        tone: "medium",
      },
      overdue_tasks: {
        label: "Overdue tasks",
        value: String(stats.overdueTasks),
        tone: "navy",
      },
      upcoming_meetings: {
        label: "Upcoming meetings",
        value: String(stats.upcomingMeetings),
        tone: "electric",
      },
      conversion_rate: {
        label: "Conversion rate",
        value: stats.conversionRate,
        hint: "Won / (won + lost)",
        tone: "royal",
      },
      follow_ups_today: {
        label: "Follow-ups due today",
        value: String(stats.followUpsToday),
        tone: "medium",
      },
    }),
    [stats],
  );

  function move(id: string, dir: -1 | 1) {
    setWidgets((prev) => {
      const idx = prev.indexOf(id);
      if (idx < 0) return prev;
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  function hide(id: string) {
    setWidgets((prev) => prev.filter((w) => w !== id));
  }

  function restoreAll() {
    setWidgets([...DEFAULT_WIDGETS]);
  }

  function save() {
    startTransition(async () => {
      await saveDashboardLayout(widgets);
      setEdit(false);
    });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setEdit((v) => !v)}
        >
          {edit ? "Done arranging" : "Customise dashboard"}
        </button>
        {edit ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={restoreAll}>
              Restore defaults
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save layout
            </button>
          </>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {widgets
          .filter((w) => metricMap[w])
          .map((id) => {
            const m = metricMap[id];
            return (
              <div key={id} className="relative">
                {edit ? (
                  <div className="absolute right-2 top-2 z-10 flex gap-1">
                    <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => move(id, -1)}>↑</button>
                    <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => move(id, 1)}>↓</button>
                    <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => hide(id)}>Hide</button>
                  </div>
                ) : null}
                <StatCard label={m.label} value={m.value} hint={m.hint} tone={m.tone} />
              </div>
            );
          })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {widgets.includes("pipeline_chart") ? (
          <Card className="card-light p-5">
            {edit ? (
              <div className="mb-2 flex gap-1">
                <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => move("pipeline_chart", -1)}>↑</button>
                <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => move("pipeline_chart", 1)}>↓</button>
                <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => hide("pipeline_chart")}>Hide</button>
              </div>
            ) : null}
            <h3 className="text-sm font-semibold text-[#102447]">Sales pipeline</h3>
            <div className="mt-4 space-y-3.5">
              {stages.map((s, i) => {
                const barColor = s.color && s.color !== "#94A3B8" ? s.color : CHART_BLUES[i % CHART_BLUES.length];
                const widthPct = Math.max(s.value > 0 ? 8 : 0, (s.value / maxStage) * 100);
                return (
                  <div key={s.name}>
                    <div className="mb-1.5 flex justify-between text-xs font-medium">
                      <span className="text-[#102447]">
                        {s.name}
                        <span className="ml-1.5 font-normal text-[#52657A]">· {s.count}</span>
                      </span>
                      <span className="font-semibold text-[#102447]">
                        £{Math.round(s.value).toLocaleString()}
                      </span>
                    </div>
                    <div className="chart-track h-3">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${widthPct}%`,
                          background: `linear-gradient(90deg, ${barColor}, ${barColor}cc)`,
                          minWidth: s.value > 0 ? "12px" : "0",
                        }}
                        title={`${s.name}: £${Math.round(s.value).toLocaleString()} (${s.count} deals)`}
                      />
                    </div>
                  </div>
                );
              })}
              {stages.length === 0 ? (
                <p className="text-sm text-[#52657A]">No pipeline stages yet.</p>
              ) : null}
            </div>
          </Card>
        ) : null}

        {widgets.includes("revenue_chart") ? (
          <Card className="card-light p-5">
            {edit ? (
              <div className="mb-2 flex gap-1">
                <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => hide("revenue_chart")}>Hide</button>
              </div>
            ) : null}
            <h3 className="text-sm font-semibold text-[#102447]">Monthly revenue (won)</h3>
            {!hasRevenue ? (
              <div className="mt-6 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-[#D9E5F0] bg-[#F8FBFE]">
                <div className="text-sm font-semibold text-[#102447]">£0 won this period</div>
                <p className="mt-1 text-xs text-[#52657A]">
                  Closed-won revenue will appear here once deals are won.
                </p>
              </div>
            ) : (
              <div className="mt-4 flex h-48 items-end gap-2 border-b border-[#D9E5F0] px-1 pb-0">
                {months.map((m) => {
                  const heightPx =
                    m.value <= 0
                      ? 4
                      : Math.max(16, Math.round((m.value / chartMax) * barMaxPx));
                  return (
                    <div
                      key={m.label}
                      className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <div
                        className="text-[0.65rem] font-semibold tabular-nums text-[#102447]"
                        title={`£${m.value.toLocaleString()}`}
                      >
                        {formatShortGbp(m.value)}
                      </div>
                      <div
                        className="relative w-full max-w-[52px] rounded-t-md"
                        style={{
                          height: `${heightPx}px`,
                          background:
                            m.value <= 0
                              ? "#D9E5F0"
                              : `linear-gradient(180deg, #38BDF8 0%, #0F6BFF 45%, #1D5FD1 100%)`,
                          boxShadow:
                            m.value > 0
                              ? "0 4px 12px rgba(15, 107, 255, 0.28)"
                              : "none",
                        }}
                        title={`${m.label}: £${m.value.toLocaleString()}`}
                      >
                        <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[#102447] px-2 py-1 text-[0.65rem] font-semibold text-white shadow-lg group-hover:block">
                          {m.label}: £{m.value.toLocaleString()}
                        </div>
                      </div>
                      <div className="pb-1 text-[0.7rem] font-semibold text-[#102447]">
                        {m.label}
                      </div>
                      <span className="sr-only">
                        {m.label}: £{m.value.toLocaleString()}
                        {m.value === 0 ? " (zero)" : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            {hasRevenue ? (
              <div className="mt-2 flex justify-between text-[0.65rem] font-medium text-[#52657A]">
                <span>Won revenue by month</span>
                <span>Peak {formatShortGbp(maxMonth)}</span>
              </div>
            ) : null}
          </Card>
        ) : null}

        {widgets.includes("lead_sources") ? (
          <Card className="card-light p-5">
            {edit ? null : null}
            <h3 className="text-sm font-semibold text-[#102447]">Lead source performance</h3>
            <div className="mt-4 space-y-3.5">
              {sources.map((s, i) => {
                const color = SOURCE_COLORS[i % SOURCE_COLORS.length];
                const widthPct = Math.max(s.count > 0 ? 10 : 0, (s.count / maxSource) * 100);
                return (
                  <div key={s.source}>
                    <div className="mb-1.5 flex justify-between text-xs font-medium">
                      <span className="flex items-center gap-2 text-[#102447]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ background: color }}
                        />
                        {s.source}
                      </span>
                      <span className="font-semibold text-[#102447]">{s.count}</span>
                    </div>
                    <div className="chart-track h-3">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${widthPct}%`,
                          background: `linear-gradient(90deg, ${color}, ${color}dd)`,
                          minWidth: s.count > 0 ? "12px" : "0",
                        }}
                        title={`${s.source}: ${s.count} leads`}
                      />
                    </div>
                  </div>
                );
              })}
              {sources.length === 0 ? (
                <p className="text-sm text-[#52657A]">No source data yet.</p>
              ) : null}
            </div>
          </Card>
        ) : null}

        {widgets.includes("recent_activity") ? (
          <Card className="card-light p-5">
            <h3 className="text-sm font-semibold text-[#102447]">Recent activity</h3>
            <div className="mt-3">
              {activities.map((a, index) => (
                <div
                  key={a.id}
                  className={`activity-row flex items-start justify-between gap-3 py-3 ${
                    index === 0 ? "activity-row-first" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`activity-title text-sm text-[#102447] ${
                        index === 0 ? "font-semibold" : "font-medium"
                      }`}
                    >
                      {a.title}
                    </div>
                    <div className="mt-0.5 text-xs capitalize text-[#52657A]">
                      {a.type.replaceAll("_", " ")}
                    </div>
                  </div>
                  <div
                    className={`shrink-0 text-xs tabular-nums ${
                      index === 0
                        ? "font-semibold text-[#102447]"
                        : "font-medium text-[#52657A]"
                    }`}
                  >
                    {a.when}
                  </div>
                </div>
              ))}
              {activities.length === 0 ? (
                <p className="py-4 text-sm text-[#52657A]">No activity yet.</p>
              ) : null}
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}

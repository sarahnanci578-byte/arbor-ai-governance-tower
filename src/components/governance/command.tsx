import { useEffect, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Kicker, Meter, Panel } from "@/components/governance/ui";
import {
  AS_OF,
  attention,
  domainCoverage,
  money,
  posture,
  postureLabel,
  spendByBu,
} from "@/lib/governance/model";
import { useGov } from "@/lib/governance/store";

const CADENCE = [
  { when: "Daily, 06:00 CT", what: "Unplanned-aircraft sweep and drift check" },
  { when: "Monday", what: "Twenty-five minute risk stand-up" },
  { when: "Thursday", what: "Change advisory for new tools" },
  { when: "Monthly", what: "Chief AI Officer pack to the CRO" },
  { when: "Quarterly", what: "Board Technology & Risk — appetite and prohibited uses" },
];

function Ring({ score }: { score: number }) {
  const radius = 42;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (score / 100) * circ;
  return (
    <div className="relative size-24 shrink-0 sm:size-28">
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--color-line)" strokeWidth="6" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-display text-4xl tabular-nums tracking-tight">{score}</span>
      </div>
    </div>
  );
}

function SpendChart({ rows }: { rows: { bu: string; spend: number }[] }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return <div className="h-56" />;
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ left: 4, right: 8, top: 4, bottom: 4 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="bu"
            width={92}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: string) => (value === "Financial Services" ? "Financial" : value)}
            tick={{ fill: "var(--color-muted)", fontSize: 12 }}
          />
          <Tooltip
            formatter={(value) => [money(Number(value)), "This month"]}
            cursor={{ fill: "var(--color-paper-2)" }}
            contentStyle={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-line)",
              borderRadius: 8,
              color: "var(--color-ink)",
              fontSize: 12,
            }}
          />
          <Bar dataKey="spend" fill="var(--color-accent)" radius={[0, 4, 4, 0]} barSize={10} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CommandView() {
  const agents = useGov((s) => s.agents);
  const policies = useGov((s) => s.policies);
  const incidents = useGov((s) => s.incidents);
  const decisions = useGov((s) => s.decisions);
  const setSection = useGov((s) => s.setSection);
  const openAgent = useGov((s) => s.openAgent);
  const picture = posture(agents, policies, incidents);
  const items = attention(agents, policies, incidents, decisions);
  const [expand, setExpand] = useState(false);
  const shown = expand ? items : items.slice(0, 5);
  const domains = domainCoverage(policies);
  const spend = spendByBu(agents);
  const production = agents.filter((agent) => agent.status === "production").length;
  const openDecisions = decisions.filter((item) => item.status === "open").length;
  const openIncidents = incidents.filter((item) => item.status === "open").length;
  const monthSpend = agents.reduce((sum, agent) => sum + agent.monthlySpend, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <Ring score={picture.score} />
          <div>
            <Kicker>Field status · {AS_OF}</Kicker>
            <h1 className="mt-1 font-display text-4xl tracking-tight text-ink md:text-5xl">
              {postureLabel(picture.score)}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted">
              {picture.score} out of 100. The field is open, restricted, or closed based on the live estate:
              controls, ground stops, and aircraft outside clearance.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Airborne", value: String(production), hint: `${agents.length} listed on Passport` },
          { label: "Clearance requests", value: String(openDecisions), hint: "Awaiting a tower decision" },
          { label: "Ground stops", value: String(openIncidents), hint: "Awaiting tower action" },
          { label: "Run cost, month", value: money(monthSpend), hint: "Across the estate" },
        ].map((stat) => (
          <Panel key={stat.label}>
            <p className="text-xs text-muted">{stat.label}</p>
            <p className="mt-2 font-display text-3xl tabular-nums tracking-tight">{stat.value}</p>
            <p className="mt-2 text-sm text-muted">{stat.hint}</p>
          </Panel>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Panel className="lg:col-span-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl tracking-tight">Field status factors</h2>
            <span className="text-xs text-muted tabular-nums">{picture.drivers.length}</span>
          </div>
          <ul className="mt-4 flex flex-col">
            {picture.drivers.map((driver) => (
              <li key={driver.id} className="flex items-baseline gap-3 border-t border-line py-3 first:border-t-0">
                <span className="w-8 shrink-0 font-mono text-sm tabular-nums text-bad">{driver.delta}</span>
                <span className="text-sm text-ink-soft">{driver.label}</span>
              </li>
            ))}
            {picture.drivers.length === 0 ? (
              <li className="text-sm text-muted">No material field restrictions.</li>
            ) : null}
          </ul>
        </Panel>

        <Panel className="lg:col-span-2">
          <h2 className="font-display text-2xl tracking-tight">Do this next</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {shown.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => (item.agentId ? openAgent(item.agentId) : setSection(item.section))}
                  className="flex min-h-11 w-full items-start gap-3 rounded-sm px-1 py-2 text-left"
                >
                  <span
                    className={
                      item.tone === "bad"
                        ? "mt-1.5 size-2 shrink-0 rounded-full bg-bad"
                        : item.tone === "warn"
                          ? "mt-1.5 size-2 shrink-0 rounded-full bg-warn"
                          : "mt-1.5 size-2 shrink-0 rounded-full bg-info"
                    }
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-sm font-medium text-ink">{item.title}</span>
                    <span className="mt-0.5 block text-sm text-muted">{item.detail}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {items.length > 5 ? (
            <button
              type="button"
              className="mt-2 min-h-11 text-sm font-medium text-accent"
              onClick={() => setExpand((value) => !value)}
            >
              {expand ? "Show fewer" : `Show all ${items.length}`}
            </button>
          ) : null}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="font-display text-2xl tracking-tight">Run cost by business</h2>
          <p className="mt-1 text-sm text-muted">December, agents that are actually spending.</p>
          <div className="mt-4">
            <SpendChart rows={spend} />
          </div>
        </Panel>
        <Panel>
          <h2 className="font-display text-2xl tracking-tight">Airworthiness coverage</h2>
          <p className="mt-1 text-sm text-muted">Share of controls in each NIST function that are enforced.</p>
          <ul className="mt-4 flex flex-col gap-4">
            {domains.map((domain) => (
              <li key={domain.domain}>
                <div className="mb-2 flex items-baseline justify-between text-sm">
                  <span className="font-medium">{domain.domain}</span>
                  <span className="tabular-nums text-muted">
                    {domain.on}/{domain.total}
                  </span>
                </div>
                <Meter value={domain.ratio} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel>
        <h2 className="font-display text-2xl tracking-tight">Operating rhythm</h2>
        <p className="mt-1 text-sm text-muted">Next stand-up is Monday. The board pack drafts the week after.</p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CADENCE.map((item) => (
            <li key={item.when} className="rounded-lg bg-paper p-3">
              <p className="text-xs font-medium text-muted">{item.when}</p>
              <p className="mt-1 text-sm">{item.what}</p>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}

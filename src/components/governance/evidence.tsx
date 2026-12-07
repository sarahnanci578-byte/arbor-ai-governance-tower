import { useMemo, useState } from "react";
import { Kicker, Panel } from "@/components/governance/ui";
import { fmtStamp } from "@/lib/governance/model";
import { useGov } from "@/lib/governance/store";

export function EvidenceView() {
  const audit = useGov((s) => s.audit);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return audit;
    return audit.filter((event) =>
      `${event.actor} ${event.action} ${event.target} ${event.detail}`.toLowerCase().includes(needle),
    );
  }, [audit, query]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Kicker>Recorded events</Kicker>
        <h1 className="mt-1 font-display text-4xl tracking-tight">Tower tape</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Who acted, on what, and why. New clearances, groundings, and airworthiness changes land here as they happen.
        </p>
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search the tower tape"
        aria-label="Search the tower tape"
        className="h-11 w-full rounded-sm border border-line bg-surface px-3 text-sm placeholder:text-faint"
      />
      <Panel className="px-0 py-0">
        <ul>
          {filtered.map((event) => (
            <li key={event.id} className="border-b border-line px-4 py-4 last:border-b-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium">
                  {event.action}
                  <span className="font-normal text-muted"> · {event.target}</span>
                </p>
                <time className="text-xs text-faint tabular-nums" dateTime={event.at}>
                  {fmtStamp(event.at)}
                </time>
              </div>
              <p className="mt-1 text-sm text-ink-soft">{event.detail}</p>
              <p className="mt-1 text-xs text-muted">{event.actor}</p>
            </li>
          ))}
          {filtered.length === 0 ? <li className="px-4 py-6 text-sm text-muted">Nothing in the log matches.</li> : null}
        </ul>
      </Panel>
    </div>
  );
}

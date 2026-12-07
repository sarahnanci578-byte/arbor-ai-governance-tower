import { useState } from "react";
import { Badge, Button, Kicker, Panel } from "@/components/governance/ui";
import { type Severity, fmtDay } from "@/lib/governance/model";
import { useGov } from "@/lib/governance/store";

function severityTone(severity: Severity) {
  if (severity === "critical" || severity === "high") return "bad" as const;
  if (severity === "medium") return "warn" as const;
  return "neutral" as const;
}

export function IncidentsView() {
  const incidents = useGov((s) => s.incidents);
  const agents = useGov((s) => s.agents);
  const containIncident = useGov((s) => s.containIncident);
  const closeIncident = useGov((s) => s.closeIncident);
  const openAgent = useGov((s) => s.openAgent);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Kicker>Ground-stop log</Kicker>
        <h1 className="mt-1 font-display text-4xl tracking-tight">Ground stops</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          A critical or high incident involving an airborne agent grounds it too. Closing requires a ground-stop
          record. The second line acts. Audit watches.
        </p>
      </div>
      {error ? (
        <p role="status" className="text-sm text-bad">
          {error}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {incidents.map((incident) => {
          const agent = agents.find((item) => item.id === incident.agentId);
          return (
            <li key={incident.id}>
              <Panel>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted">{incident.id}</span>
                  <Badge tone={severityTone(incident.severity)}>{incident.severity}</Badge>
                  <Badge
                    tone={incident.status === "open" ? "warn" : incident.status === "contained" ? "info" : "ok"}
                  >
                    {incident.status === "open" ? "Ground stop" : incident.status}
                  </Badge>
                  <span className="text-xs text-faint">{fmtDay(incident.detected)}</span>
                </div>
                <h2 className="mt-2 text-lg font-medium">{incident.title}</h2>
                <p className="mt-2 text-sm text-ink-soft">{incident.summary}</p>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted">Vector</dt>
                    <dd className="text-sm">{incident.vector}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Impact</dt>
                    <dd className="text-sm">{incident.impact}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  {agent ? (
                    <Button variant="quiet" onClick={() => openAgent(agent.id)}>
                      {agent.name}
                    </Button>
                  ) : null}
                  {incident.status === "open" ? (
                    <Button
                      variant="primary"
                      onClick={() => setError(containIncident(incident.id))}
                    >
                      Ground stop
                    </Button>
                  ) : null}
                  {incident.status !== "closed" ? (
                    <Button variant="secondary" onClick={() => setError(closeIncident(incident.id))}>
                      Close
                    </Button>
                  ) : null}
                </div>
              </Panel>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

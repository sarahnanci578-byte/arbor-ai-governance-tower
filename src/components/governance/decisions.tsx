import { useState } from "react";
import { Badge, Button, Kicker, Panel, cn } from "@/components/governance/ui";
import {
  type Outcome,
  KIND_LABEL,
  approveBlock,
  conditionBlock,
  denyBlock,
  fmtDay,
  personaById,
} from "@/lib/governance/model";
import { useGov } from "@/lib/governance/store";

export function DecisionsView() {
  const decisions = useGov((s) => s.decisions);
  const agents = useGov((s) => s.agents);
  const policies = useGov((s) => s.policies);
  const personaId = useGov((s) => s.personaId);
  const resolveDecision = useGov((s) => s.resolveDecision);
  const openAgent = useGov((s) => s.openAgent);
  const [showClosed, setShowClosed] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const persona = personaById(personaId);
  const open = decisions.filter((item) => item.status === "open");
  const closed = decisions.filter((item) => item.status !== "open");

  const act = (id: string, outcome: Outcome) => {
    const reason = resolveDecision(id, outcome, notes[id] ?? "");
    setErrors((current) => ({ ...current, [id]: reason }));
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Kicker>Clearance desk · {open.length} awaiting review</Kicker>
        <h1 className="mt-1 font-display text-4xl tracking-tight">Clearance</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Arbor recommends. You decide, in the name of {persona.name}. A high-risk departure that would break a
          control cannot be cleared until the control holds. Write the rationale — it becomes part of the tower tape.
        </p>
      </div>

      <ul className="flex flex-col gap-4">
        {open.map((decision) => {
          const agent = agents.find((item) => item.id === decision.agentId);
          if (!agent) return null;
          const approveReason = approveBlock(policies, agent, decision, persona);
          const conditionReason = conditionBlock(agent, decision, persona);
          const denyReason = denyBlock(persona);
          return (
            <li key={decision.id}>
              <Panel>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted">{decision.id}</span>
                  <Badge>{KIND_LABEL[decision.kind]}</Badge>
                  <Badge tone={decision.recommendation === "deny" ? "bad" : decision.recommendation === "condition" ? "warn" : "ok"}>
                    Recommends {decision.recommendation}
                  </Badge>
                  <span className="text-xs text-faint">{fmtDay(decision.submitted)}</span>
                </div>
                <h2 className="mt-2 text-lg font-medium">{decision.title}</h2>
                <p className="mt-2 text-sm text-ink-soft">{decision.summary}</p>
                <p className="mt-2 text-sm text-muted">{decision.risk}</p>
                <button type="button" className="mt-3 min-h-11 text-sm font-medium text-accent" onClick={() => openAgent(agent.id)}>
                  {agent.id} · {agent.name}
                </button>
                <div className="mt-4 border-l-2 border-accent pl-3">
                  <p className="text-xs font-medium tracking-widest text-muted uppercase">Tower recommends</p>
                  <p className="mt-1 text-sm">{decision.recommendationNote}</p>
                </div>
                <label className="mt-4 block">
                  <span className="mb-1 block text-xs font-medium text-muted">Rationale for the record</span>
                  <textarea
                    value={notes[decision.id] ?? ""}
                    onChange={(event) => setNotes((current) => ({ ...current, [decision.id]: event.target.value }))}
                    rows={3}
                    className="w-full rounded-sm border border-line bg-paper px-3 py-2 text-sm placeholder:text-faint"
                    placeholder="Why this outcome"
                  />
                </label>
                <button
                  type="button"
                  className="mt-1 min-h-11 text-sm text-accent"
                  onClick={() => setNotes((current) => ({ ...current, [decision.id]: decision.recommendationNote }))}
                >
                  Use the tower rationale
                </button>
                {errors[decision.id] ? <p className="mt-2 text-sm text-bad">{errors[decision.id]}</p> : null}
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <div>
                    <Button variant="primary" className="w-full" disabled={Boolean(approveReason)} onClick={() => act(decision.id, "approved")}>
                      {decision.kind === "promote" ? "Clear for departure" : "Approve"}
                    </Button>
                    {approveReason ? <p className="mt-1 text-xs text-muted">{approveReason}</p> : null}
                  </div>
                  <div>
                    <Button
                      variant="secondary"
                      className="w-full"
                      disabled={Boolean(conditionReason)}
                      onClick={() => act(decision.id, "conditioned")}
                    >
                      Condition
                    </Button>
                    {conditionReason ? <p className="mt-1 text-xs text-muted">{conditionReason}</p> : null}
                  </div>
                  <div>
                    <Button variant="danger" className="w-full" disabled={Boolean(denyReason)} onClick={() => act(decision.id, "denied")}>
                      Deny
                    </Button>
                    {denyReason ? <p className="mt-1 text-xs text-muted">{denyReason}</p> : null}
                  </div>
                </div>
              </Panel>
            </li>
          );
        })}
        {open.length === 0 ? (
          <li>
            <Panel>
              <p className="text-sm text-muted">The clearance desk is clear. New flight plans from Passport land here.</p>
            </Panel>
          </li>
        ) : null}
      </ul>

      {closed.length ? (
        <div>
          <button
            type="button"
            className="min-h-11 text-sm font-medium"
            onClick={() => setShowClosed((value) => !value)}
          >
            {showClosed ? "Hide" : "Show"} {closed.length} closed
          </button>
          {showClosed ? (
            <ul className={cn("mt-3 flex flex-col gap-3")}>
              {closed.map((decision) => (
                <li key={decision.id}>
                  <Panel>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted">{decision.id}</span>
                      <Badge tone={decision.status === "denied" ? "bad" : decision.status === "conditioned" ? "warn" : "ok"}>
                        {decision.status}
                      </Badge>
                    </div>
                    <h2 className="mt-2 text-base font-medium">{decision.title}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {decision.resolvedBy}
                      {decision.resolvedAt ? ` · ${fmtDay(decision.resolvedAt.slice(0, 10))}` : ""}
                    </p>
                    {decision.resolvedNote ? <p className="mt-2 text-sm">{decision.resolvedNote}</p> : null}
                  </Panel>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

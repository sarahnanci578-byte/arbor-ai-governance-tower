import { useState } from "react";
import { Badge, Kicker, Panel, cn } from "@/components/governance/ui";
import { personaById, policyToggleBlock } from "@/lib/governance/model";
import { useGov } from "@/lib/governance/store";

export function ControlsView() {
  const policies = useGov((s) => s.policies);
  const personaId = useGov((s) => s.personaId);
  const togglePolicy = useGov((s) => s.togglePolicy);
  const [error, setError] = useState<string | null>(null);
  const persona = personaById(personaId);
  const locked = policyToggleBlock(persona);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Kicker>Airworthiness</Kicker>
        <h1 className="mt-1 font-display text-4xl tracking-tight">Eight checks, with a witness</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Eval floor, model card, and spend cap are part of airworthiness. Every change goes on the tower tape.
          Only the second line can make a change.
          {locked ? ` ${locked}` : " You can enforce the three that are still off."}
        </p>
      </div>
      {error ? (
        <p role="status" className="text-sm text-bad">
          {error}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {policies.map((policy) => (
          <li key={policy.id}>
            <Panel className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted">{policy.code}</span>
                  <Badge tone={policy.enforced ? "ok" : "warn"}>{policy.enforced ? "Enforced" : "Not enforced"}</Badge>
                  <Badge>{policy.domain}</Badge>
                </div>
                <h2 className="mt-2 text-base font-medium">{policy.name}</h2>
                <p className="mt-1 text-sm text-muted">{policy.statement}</p>
                <p className="mt-2 text-xs text-faint">{policy.standard}</p>
              </div>
              <button
                type="button"
                aria-pressed={policy.enforced}
                disabled={Boolean(locked)}
                onClick={() => {
                  const reason = togglePolicy(policy.id);
                  setError(reason);
                }}
                className={cn(
                  "flex min-h-11 shrink-0 items-center justify-between gap-3 rounded-sm border border-line px-3 sm:w-40",
                  locked && "opacity-40",
                )}
              >
                <span className="text-sm">{policy.enforced ? "On" : "Off"}</span>
                <span className={cn("flex h-6 w-11 items-center rounded-full", policy.enforced ? "bg-accent" : "bg-paper-2")}>
                  <span
                    className={cn(
                      "size-5 rounded-full bg-surface",
                      policy.enforced ? "translate-x-5" : "translate-x-0.5",
                    )}
                  />
                </span>
              </button>
            </Panel>
          </li>
        ))}
      </ul>
    </div>
  );
}

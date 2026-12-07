import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Badge, Button, Field, Kicker, Meter, Panel, cn, controlClass, statusTone, tierTone } from "@/components/governance/ui";
import {
  BUS,
  type Agent,
  type AgentStatus,
  type Tier,
  STATUS_LABEL,
  TIER_LABEL,
  fmtDay,
  money,
  ownsOrSecond,
  personaById,
  releaseBlock,
} from "@/lib/governance/model";
import { useGov } from "@/lib/governance/store";

const STATUSES: Array<AgentStatus | "all"> = [
  "all",
  "production",
  "sandbox",
  "proposed",
  "suspended",
  "quarantine",
  "blocked",
];

const TIERS: Array<Tier | "all"> = ["all", "high", "limited", "minimal", "prohibited"];

export function RegistryView() {
  const agents = useGov((s) => s.agents);
  const personaId = useGov((s) => s.personaId);
  const focusAgentId = useGov((s) => s.focusAgentId);
  const clearFocus = useGov((s) => s.clearFocus);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<AgentStatus | "all">("all");
  const [tier, setTier] = useState<Tier | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [proposing, setProposing] = useState(false);

  useEffect(() => {
    if (!focusAgentId) return;
    setSelectedId(focusAgentId);
    setProposing(false);
    clearFocus();
  }, [focusAgentId, clearFocus]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return agents.filter((agent) => {
      if (status !== "all" && agent.status !== status) return false;
      if (tier !== "all" && agent.tier !== tier) return false;
      if (!needle) return true;
      return `${agent.id} ${agent.name} ${agent.bu} ${agent.owner} ${agent.purpose}`.toLowerCase().includes(needle);
    });
  }, [agents, query, status, tier]);

  const selected = agents.find((agent) => agent.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Kicker>{agents.length} agents</Kicker>
          <h1 className="mt-1 font-display text-4xl tracking-tight">Passport</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Passport control: no record, no movement. Each agent must be named, tiered, and owned before it can act.
            {` ${personaById(personaId).name} is the actor on any change.`}
          </p>
        </div>
        <Button variant="primary" onClick={() => { setProposing(true); setSelectedId(null); }}>
          File a flight plan
        </Button>
      </div>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search name, owner, business"
        aria-label="Search Passport"
        className="h-11 w-full rounded-sm border border-line bg-surface px-3 text-sm placeholder:text-faint"
      />

      <div className="flex flex-col gap-2">
        <div className="flex min-w-0 gap-2 overflow-x-auto">
          {STATUSES.map((item) => (
            <FilterChip key={item} active={status === item} onClick={() => setStatus(item)}>
              {item === "all" ? "All states" : STATUS_LABEL[item]}
            </FilterChip>
          ))}
        </div>
        <div className="flex min-w-0 gap-2 overflow-x-auto">
          {TIERS.map((item) => (
            <FilterChip key={item} active={tier === item} onClick={() => setTier(item)}>
              {item === "all" ? "All tiers" : TIER_LABEL[item]}
            </FilterChip>
          ))}
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {filtered.map((agent) => (
          <li key={agent.id}>
            <button
              type="button"
              onClick={() => { setSelectedId(agent.id); setProposing(false); }}
              className="w-full rounded-xl border border-line bg-surface p-4 text-left"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted">{agent.id}</span>
                <Badge tone={tierTone(agent.tier)}>{TIER_LABEL[agent.tier]}</Badge>
                <Badge tone={statusTone(agent.status)}>{STATUS_LABEL[agent.status]}</Badge>
              </div>
              <p className="mt-2 text-base font-medium">{agent.name}</p>
              <p className="mt-1 text-sm text-muted">
                {agent.bu} · {agent.owner}
              </p>
            </button>
          </li>
        ))}
        {filtered.length === 0 ? (
          <li className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">No agent matches.</li>
        ) : null}
      </ul>

      {selected ? <AgentSheet agent={selected} onClose={() => setSelectedId(null)} /> : null}
      {proposing ? <ProposeSheet onClose={() => setProposing(false)} /> : null}
    </div>
  );
}

function FilterChip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-11 shrink-0 rounded-sm px-3 text-sm",
        active ? "bg-accent text-accent-fg" : "border border-line bg-surface text-ink-soft",
      )}
    >
      {children}
    </button>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/30" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="enter shadow-panel relative flex h-full w-full max-w-lg flex-col overflow-y-auto bg-surface"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
          <h2 className="font-display text-2xl tracking-tight">{title}</h2>
          <Button variant="quiet" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="flex flex-col gap-4 px-4 py-4">{children}</div>
      </aside>
    </div>
  );
}

function AgentSheet({ agent, onClose }: { agent: Agent; onClose: () => void }) {
  const personaId = useGov((s) => s.personaId);
  const suspendAgent = useGov((s) => s.suspendAgent);
  const returnToSandbox = useGov((s) => s.returnToSandbox);
  const setHumanGate = useGov((s) => s.setHumanGate);
  const setModelCard = useGov((s) => s.setModelCard);
  const throttleSpend = useGov((s) => s.throttleSpend);
  const assignStewards = useGov((s) => s.assignStewards);
  const releaseQuarantine = useGov((s) => s.releaseQuarantine);
  const [error, setError] = useState<string | null>(null);
  const [owner, setOwner] = useState(agent.owner === "Unregistered" ? "" : agent.owner);
  const [deputy, setDeputy] = useState(agent.deputy === "—" ? "" : agent.deputy);
  const persona = personaById(personaId);
  const spendRatio = agent.spendCap > 0 ? Math.min(1, agent.monthlySpend / agent.spendCap) : 0;
  const gateBlock = ownsOrSecond(persona, agent, "change runtime controls");

  useEffect(() => {
    setOwner(agent.owner === "Unregistered" ? "" : agent.owner);
    setDeputy(agent.deputy === "—" ? "" : agent.deputy);
    setError(null);
  }, [agent.id, agent.owner, agent.deputy]);

  const run = (result: string | null) => setError(result);

  return (
    <Sheet title={agent.name} onClose={onClose}>
      <div className="flex flex-wrap gap-2">
        <Badge tone={tierTone(agent.tier)}>{TIER_LABEL[agent.tier]}</Badge>
        <Badge tone={statusTone(agent.status)}>{STATUS_LABEL[agent.status]}</Badge>
        <span className="font-mono text-xs text-muted">{agent.id}</span>
      </div>
      <p className="text-sm text-ink-soft">{agent.purpose}</p>
      {agent.clearanceNote ? <p className="text-sm text-muted">{agent.clearanceNote}</p> : null}
      {error ? <p className="text-sm text-bad">{error}</p> : null}

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted">Owner</dt>
          <dd>{agent.owner}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Deputy</dt>
          <dd>{agent.deputy}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Business</dt>
          <dd>{agent.bu}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Footprint</dt>
          <dd>{agent.footprint}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Model</dt>
          <dd>{agent.model}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Since</dt>
          <dd>{fmtDay(agent.launched)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Airworthiness eval</dt>
          <dd className="tabular-nums">{agent.evalScore == null ? "None" : agent.evalScore.toFixed(1)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Retention</dt>
          <dd className="tabular-nums">{agent.retentionDays} days</dd>
        </div>
      </dl>

      <div>
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span>Spend this month</span>
          <span className="tabular-nums text-muted">
            {money(agent.monthlySpend)} / {money(agent.spendCap)}
          </span>
        </div>
        <Meter value={spendRatio} />
        {agent.monthlySpend > agent.spendCap ? (
          <div className="mt-2">
            <Badge tone="warn">Airworthiness cap exceeded</Badge>
          </div>
        ) : null}
      </div>

      <div>
        <p className="text-xs text-muted">Tools</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {agent.tools.length ? agent.tools.map((tool) => <Badge key={tool}>{tool}</Badge>) : <span className="text-sm text-muted">None yet</span>}
        </div>
      </div>
      <div>
        <p className="text-xs text-muted">Data</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {agent.dataClasses.length ? (
            agent.dataClasses.map((item) => <Badge key={item}>{item}</Badge>)
          ) : (
            <span className="text-sm text-muted">Not classified</span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <ToggleRow
          label="Gate check on irreversible action"
          on={agent.humanGate}
          disabled={Boolean(gateBlock)}
          onClick={() => run(setHumanGate(agent.id, !agent.humanGate))}
        />
        <ToggleRow
          label="Airworthiness model card current"
          on={agent.modelCard}
          disabled={Boolean(gateBlock)}
          onClick={() => run(setModelCard(agent.id, !agent.modelCard))}
        />
      </div>

      <div className="flex flex-col gap-2">
        {agent.status === "production" || agent.status === "sandbox" ? (
          <Button variant="danger" onClick={() => run(suspendAgent(agent.id))}>
            Ground it
          </Button>
        ) : null}
        {agent.status === "suspended" || agent.status === "production" ? (
          <Button variant="secondary" onClick={() => run(returnToSandbox(agent.id))}>
            Return to holding
          </Button>
        ) : null}
        {agent.monthlySpend > agent.spendCap ? (
          <Button variant="secondary" onClick={() => run(throttleSpend(agent.id))}>
            Throttle to cap
          </Button>
        ) : null}
      </div>

      {agent.status === "quarantine" ? (
        <Panel className="bg-paper">
          <h3 className="text-sm font-medium">No flight plan</h3>
          <p className="mt-1 text-sm text-muted">An aircraft that showed up anyway. Second line only, with an owner and deputy.</p>
          <div className="mt-3 grid gap-3">
            <Field label="Owner">
              <input value={owner} onChange={(event) => setOwner(event.target.value)} className={cn(controlClass, "h-11")} />
            </Field>
            <Field label="Deputy">
              <input value={deputy} onChange={(event) => setDeputy(event.target.value)} className={cn(controlClass, "h-11")} />
            </Field>
            <Button variant="secondary" onClick={() => run(assignStewards(agent.id, owner, deputy))}>
              Name the stewards
            </Button>
            <Button variant="primary" disabled={Boolean(releaseBlock(persona, agent))} onClick={() => run(releaseQuarantine(agent.id))}>
              Move to holding
            </Button>
          </div>
        </Panel>
      ) : null}
    </Sheet>
  );
}

function ToggleRow({
  label,
  on,
  disabled,
  onClick,
}: {
  label: string;
  on: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-11 items-center justify-between gap-3 rounded-sm border border-line px-3 text-left text-sm disabled:opacity-40"
    >
      <span>{label}</span>
      <span className={cn("flex h-6 w-11 shrink-0 items-center rounded-full", on ? "bg-accent" : "bg-paper-2")}>
        <span className={cn("size-5 rounded-full bg-surface", on ? "translate-x-5" : "translate-x-0.5")} />
      </span>
    </button>
  );
}

function ProposeSheet({ onClose }: { onClose: () => void }) {
  const proposeAgent = useGov((s) => s.proposeAgent);
  const [name, setName] = useState("");
  const [bu, setBu] = useState<string>(BUS[0]);
  const [purpose, setPurpose] = useState("");
  const [tier, setTier] = useState<"minimal" | "limited" | "high">("limited");
  const [owner, setOwner] = useState("");
  const [deputy, setDeputy] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <Sheet title="File a flight plan" onClose={onClose}>
      <p className="text-sm text-muted">
        A filed plan appears on Passport and opens a clearance request. Prohibited uses do not take off. Talk to
        Legal before a prototype exists.
      </p>
      {error ? <p className="text-sm text-bad">{error}</p> : null}
      <Field label="Name">
        <input value={name} onChange={(event) => setName(event.target.value)} className={cn(controlClass, "h-11")} />
      </Field>
      <Field label="Business">
        <select value={bu} onChange={(event) => setBu(event.target.value)} className={cn(controlClass, "h-11")}>
          {BUS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </Field>
      <Field label="What it does">
        <textarea value={purpose} onChange={(event) => setPurpose(event.target.value)} rows={3} className={cn(controlClass, "py-2")} />
      </Field>
      <div className="flex gap-2">
        {(["minimal", "limited", "high"] as const).map((item) => (
          <FilterChip key={item} active={tier === item} onClick={() => setTier(item)}>
            {TIER_LABEL[item]}
          </FilterChip>
        ))}
      </div>
      <Field label="Owner">
        <input value={owner} onChange={(event) => setOwner(event.target.value)} className={cn(controlClass, "h-11")} />
      </Field>
      <Field label="Deputy">
        <input value={deputy} onChange={(event) => setDeputy(event.target.value)} className={cn(controlClass, "h-11")} />
      </Field>
      <Button
        variant="primary"
        onClick={() => {
          const reason = proposeAgent({ name, bu, purpose, tier, owner, deputy });
          setError(reason);
          if (!reason) onClose();
        }}
      >
        File flight plan
      </Button>
    </Sheet>
  );
}

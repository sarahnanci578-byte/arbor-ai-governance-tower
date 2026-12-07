export type Tier = "prohibited" | "high" | "limited" | "minimal";
export type AgentStatus =
  | "proposed"
  | "sandbox"
  | "production"
  | "suspended"
  | "retired"
  | "blocked"
  | "quarantine";
export type Domain = "Govern" | "Map" | "Measure" | "Manage";
export type DecisionKind = "promote" | "tool" | "exception" | "register" | "restore" | "appeal";
export type Outcome = "approved" | "denied" | "conditioned";
export type Recommendation = "approve" | "deny" | "condition";
export type Severity = "critical" | "high" | "medium" | "low";
export type SectionId =
  | "command"
  | "registry"
  | "decisions"
  | "controls"
  | "incidents"
  | "evidence"
  | "charter";

export type Agent = {
  id: string;
  name: string;
  bu: string;
  purpose: string;
  owner: string;
  deputy: string;
  tier: Tier;
  status: AgentStatus;
  model: string;
  tools: string[];
  dataClasses: string[];
  monthlySpend: number;
  spendCap: number;
  evalScore: number | null;
  humanGate: boolean;
  irreversible: boolean;
  modelCard: boolean;
  retentionDays: number;
  shadow: boolean;
  launched: string;
  footprint: string;
  clearanceNote: string;
};

export type Policy = {
  id: string;
  code: string;
  name: string;
  domain: Domain;
  statement: string;
  critical: boolean;
  enforced: boolean;
  standard: string;
};

export type Decision = {
  id: string;
  kind: DecisionKind;
  agentId: string;
  title: string;
  requester: string;
  summary: string;
  risk: string;
  recommendation: Recommendation;
  recommendationNote: string;
  toolName?: string;
  submitted: string;
  status: "open" | Outcome;
  resolvedBy?: string;
  resolvedAt?: string;
  resolvedNote?: string;
};

export type Incident = {
  id: string;
  agentId: string;
  title: string;
  severity: Severity;
  status: "open" | "contained" | "closed";
  detected: string;
  vector: string;
  impact: string;
  summary: string;
};

export type AuditEvent = {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
};

export type Persona = {
  id: string;
  name: string;
  title: string;
  line: 1 | 2 | 3;
  bu?: string;
};

export type Driver = { id: string; label: string; delta: number };
export type Attention = {
  id: string;
  tone: "bad" | "warn" | "info";
  title: string;
  detail: string;
  section: SectionId;
  agentId?: string;
};

export const AS_OF = "5 December 2026";

export const PERSONAS: Persona[] = [
  { id: "nia", name: "Nia Okonkwo", title: "Head of Arbor", line: 2 },
  { id: "helena", name: "Helena Cho", title: "Chief Risk Officer", line: 2 },
  { id: "marcus", name: "Marcus Hale", title: "VP, Supply Chain", line: 1, bu: "Supply Chain" },
  { id: "priya", name: "Priya Shah", title: "Internal Audit", line: 3 },
];

export const BUS = [
  "Retail",
  "Supply Chain",
  "Logistics",
  "Financial Services",
  "Finance",
  "Health",
  "People",
  "Procurement",
  "Marketing",
  "Corporate",
] as const;

export const STATUS_LABEL: Record<AgentStatus, string> = {
  proposed: "Flight plan filed",
  sandbox: "Holding",
  production: "Airborne",
  suspended: "Grounded",
  retired: "Retired",
  blocked: "Blocked",
  quarantine: "No flight plan",
};

export const KIND_LABEL: Record<DecisionKind, string> = {
  promote: "Departure clearance",
  tool: "Tool expansion",
  exception: "Exception",
  register: "Flight-plan filing",
  restore: "Return to air",
  appeal: "Appeal",
};

export const TIER_LABEL: Record<Tier, string> = {
  prohibited: "Prohibited",
  high: "High",
  limited: "Limited",
  minimal: "Minimal",
};

export function lineLabel(line: 1 | 2 | 3) {
  if (line === 1) return "First line";
  if (line === 2) return "Second line";
  return "Third line";
}

export function lineBlurb(line: 1 | 2 | 3) {
  if (line === 1) return "Owns the outcome. Cannot clear high-risk uses, prohibited uses, or exceptions.";
  if (line === 2) return "Independent challenge. Enforces the library and clears within appetite.";
  return "Observes and tests. Cannot change the estate or the record of a decision.";
}

export function personaById(id: string) {
  return PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];
}

export function money(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function fmtDay(day: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

export function fmtStamp(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function postureLabel(score: number) {
  if (score >= 85) return "Open";
  if (score >= 70) return "Restricted";
  return "Closed";
}

function enforced(policies: Policy[], id: string) {
  return policies.find((p) => p.id === id)?.enforced ?? false;
}

export function posture(agents: Agent[], policies: Policy[], incidents: Incident[]) {
  const drivers: Driver[] = [];
  let score = 100;
  const hit = (id: string, label: string, delta: number) => {
    score += delta;
    drivers.push({ id, label, delta });
  };

  const shadows = agents.filter((a) => a.shadow && a.status === "quarantine");
  if (shadows.length) {
    hit("shadow", `${shadows.length} unregistered aircraft has no flight plan`, -8 * shadows.length);
  }
  if (!enforced(policies, "pol-08") && shadows.length) {
    hit("pol-08", "POL-08 no-flight-plan response is not enforced", -6);
  }

  for (const agent of agents) {
    if (agent.tier === "prohibited" && agent.status !== "blocked" && agent.status !== "retired") {
      hit(`ban-${agent.id}`, `${agent.name} is a prohibited use and is not blocked`, -20);
    }
  }

  if (enforced(policies, "pol-03")) {
    for (const agent of agents) {
      if (
        agent.status === "production" &&
        agent.tier === "high" &&
        agent.irreversible &&
        !agent.humanGate
      ) {
        hit(`gate-${agent.id}`, `${agent.name} can act irreversibly without a gate check`, -6);
      }
    }
  } else {
    hit("pol-03", "POL-03 human oversight is not enforced", -8);
  }

  if (enforced(policies, "pol-04")) {
    for (const agent of agents) {
      if (agent.status === "production" && agent.evalScore != null && agent.evalScore < 92) {
        hit(
          `eval-${agent.id}`,
          `${agent.name} is airborne below the 92 airworthiness eval floor (${agent.evalScore.toFixed(1)})`,
          -5,
        );
      }
    }
  } else {
    hit("pol-04", "POL-04 eval floor is not enforced", -6);
  }

  for (const agent of agents) {
    if (agent.monthlySpend > agent.spendCap && agent.status === "production") {
      hit(`spend-${agent.id}`, `${agent.name} is over its airworthiness spend cap`, -4);
    }
  }
  if (!enforced(policies, "pol-05")) {
    hit("pol-05", "POL-05 spend caps are watched, not enforced", -4);
  }

  for (const incident of incidents) {
    if (incident.status !== "open") continue;
    const delta =
      incident.severity === "critical" ? -10 : incident.severity === "high" ? -6 : incident.severity === "medium" ? -3 : -1;
    hit(`inc-${incident.id}`, `${incident.id} ground stop · ${incident.severity}`, delta);
  }

  for (const agent of agents) {
    if (
      agent.tier === "high" &&
      !agent.modelCard &&
      (agent.status === "sandbox" || agent.status === "production")
    ) {
      hit(`card-${agent.id}`, `${agent.name} has no current airworthiness model card`, -4);
    }
  }

  if (!enforced(policies, "pol-06")) {
    hit("pol-06", "POL-06 tool-expansion review is not enforced", -3);
  }

  score = Math.max(0, Math.min(100, score));
  drivers.sort((a, b) => a.delta - b.delta);
  return { score, drivers: drivers.filter((d) => d.delta !== 0) };
}

export function domainCoverage(policies: Policy[]) {
  const domains: Domain[] = ["Govern", "Map", "Measure", "Manage"];
  return domains.map((domain) => {
    const rows = policies.filter((p) => p.domain === domain);
    const on = rows.filter((p) => p.enforced).length;
    return { domain, on, total: rows.length, ratio: rows.length ? on / rows.length : 0 };
  });
}

export function spendByBu(agents: Agent[]) {
  const map = new Map<string, number>();
  for (const agent of agents) {
    if (agent.monthlySpend <= 0) continue;
    map.set(agent.bu, (map.get(agent.bu) ?? 0) + agent.monthlySpend);
  }
  return [...map.entries()]
    .map(([bu, spend]) => ({ bu, spend }))
    .sort((a, b) => b.spend - a.spend);
}

export function attention(
  agents: Agent[],
  policies: Policy[],
  incidents: Incident[],
  decisions: Decision[],
): Attention[] {
  const items: Attention[] = [];
  for (const incident of incidents) {
    if (incident.status !== "open") continue;
    items.push({
      id: incident.id,
      tone: incident.severity === "critical" || incident.severity === "high" ? "bad" : "warn",
      title: `${incident.id} is an active ground stop`,
      detail: incident.title,
      section: "incidents",
    });
  }
  for (const agent of agents) {
    if (agent.shadow && agent.status === "quarantine") {
      items.push({
        id: `q-${agent.id}`,
        tone: "bad",
        title: `${agent.name} has no owner`,
        detail: "No flight plan is on file. Name an owner before moving this aircraft to holding.",
        section: "registry",
        agentId: agent.id,
      });
    }
  }
  for (const agent of agents) {
    if (agent.status === "production" && agent.tier === "high" && agent.irreversible && !agent.humanGate) {
      items.push({
        id: `g-${agent.id}`,
        tone: "bad",
        title: `${agent.name} has no gate check`,
        detail: "It can take an irreversible action on its own.",
        section: "registry",
        agentId: agent.id,
      });
    }
  }
  for (const agent of agents) {
    if (agent.status === "production" && agent.evalScore != null && agent.evalScore < 92) {
      items.push({
        id: `e-${agent.id}`,
        tone: "warn",
        title: `${agent.name} is below the airworthiness eval floor`,
        detail: `${agent.evalScore.toFixed(1)} against a floor of 92. Pull it back or re-eval before it stays.`,
        section: "registry",
        agentId: agent.id,
      });
    }
  }
  for (const agent of agents) {
    if (agent.status === "production" && agent.monthlySpend > agent.spendCap) {
      items.push({
        id: `s-${agent.id}`,
        tone: "warn",
        title: `${agent.name} is over its airworthiness spend cap`,
        detail: `${money(agent.monthlySpend)} against ${money(agent.spendCap)}. Throttle it or take an exception through the queue.`,
        section: "registry",
        agentId: agent.id,
      });
    }
  }
  for (const agent of agents) {
    if (agent.tier === "high" && !agent.modelCard && (agent.status === "sandbox" || agent.status === "production")) {
      items.push({
        id: `m-${agent.id}`,
        tone: "warn",
        title: `${agent.name} is missing an airworthiness model card`,
        detail: "High-risk clearance does not move without one.",
        section: "registry",
        agentId: agent.id,
      });
    }
  }
  const open = decisions.filter((d) => d.status === "open");
  if (open.length) {
    items.push({
      id: "queue",
      tone: "info",
      title: `${open.length} decisions are waiting`,
      detail: "Arbor has a recommendation on each. Clear only when airworthiness checks hold.",
      section: "decisions",
    });
  }
  for (const policy of policies) {
    if (!policy.critical || policy.enforced) continue;
    items.push({
      id: policy.id,
      tone: "info",
      title: `${policy.code} is not enforced`,
      detail: policy.name,
      section: "controls",
    });
  }
  return items;
}

function auditLine(persona: Persona) {
  if (persona.line === 3) return "Internal Audit observes. It does not change the estate.";
  return null;
}

export function approveBlock(policies: Policy[], agent: Agent, decision: Decision, persona: Persona) {
  const audit = auditLine(persona);
  if (audit) return audit;
  if (
    persona.line === 1 &&
    (agent.tier === "high" || agent.tier === "prohibited" || decision.kind === "exception")
  ) {
    return "First line cannot clear a high-risk use, a prohibited use, or a policy exception.";
  }
  if (agent.tier === "prohibited") {
    return "POL-02 is absolute. A prohibited use cannot be approved into service.";
  }
  if (decision.kind === "promote" || decision.kind === "restore") {
    if (enforced(policies, "pol-04") && (agent.evalScore == null || agent.evalScore < 92)) {
      return `POL-04 blocks departure. Eval is ${agent.evalScore == null ? "missing" : agent.evalScore.toFixed(1)} and the floor is 92.`;
    }
    if (
      enforced(policies, "pol-03") &&
      agent.tier === "high" &&
      agent.irreversible &&
      !agent.humanGate
    ) {
      return "POL-03 blocks departure. Turn the gate check on before this agent can act irreversibly.";
    }
    if (agent.tier === "high" && !agent.modelCard) {
      return "A high-risk agent needs a current model card before departure. Mark it current, or condition the request.";
    }
    if (enforced(policies, "pol-01") && (agent.owner === "Unregistered" || !agent.owner || !agent.deputy)) {
      return "POL-01 blocks departure. Name an owner and a deputy first.";
    }
  }
  if (decision.kind === "tool" && enforced(policies, "pol-06")) {
    return "POL-06 is enforced. An external customer channel waits on a finished consent and records review.";
  }
  return null;
}

export function conditionBlock(agent: Agent, decision: Decision, persona: Persona) {
  const audit = auditLine(persona);
  if (audit) return audit;
  if (agent.tier === "prohibited") {
    return "POL-02 is absolute. A prohibited use cannot be conditioned into service. Deny it.";
  }
  if (persona.line === 1 && (agent.tier === "high" || decision.kind === "exception")) {
    return "First line cannot condition a high-risk use or a policy exception.";
  }
  return null;
}

export function denyBlock(persona: Persona) {
  return auditLine(persona);
}

export function applyOutcome(agent: Agent, decision: Decision, outcome: Outcome): Agent {
  if (outcome === "denied") return agent;
  if (decision.kind === "promote") {
    if (outcome === "approved") {
      return {
        ...agent,
        status: "production",
        spendCap: Math.max(agent.spendCap, 40000),
        clearanceNote: "Southeast pilot. Cleared after the controls in POL-03 and the model card were met.",
      };
    }
    return {
      ...agent,
      status: "sandbox",
      humanGate: true,
      spendCap: Math.min(agent.spendCap, 15000),
      clearanceNote:
        "Not cleared for departure. A gate check is mandatory and the cap is $15k. File a new clearance once the model card is current.",
    };
  }
  if (decision.kind === "tool") {
    if (outcome === "conditioned") {
      return { ...agent, clearanceNote: "External messaging withheld. In-app templates only, no free text to customers." };
    }
    const tool = decision.toolName ?? "New tool";
    return {
      ...agent,
      tools: agent.tools.includes(tool) ? agent.tools : [...agent.tools, tool],
      clearanceNote: `${tool} added by ${decision.id}.`,
    };
  }
  if (decision.kind === "exception") {
    if (outcome === "approved") {
      return {
        ...agent,
        retentionDays: 90,
        clearanceNote: "Retention exception: 90 days. Expires 5 Mar 2027.",
      };
    }
    return {
      ...agent,
      retentionDays: 45,
      clearanceNote: "Escalated threads only, 45 days. Routine chats stay at 30.",
    };
  }
  if (decision.kind === "register") {
    const base = { ...agent, status: "sandbox" as const };
    if (outcome === "approved") {
      return { ...base, clearanceNote: "In holding. No production data." };
    }
    return {
      ...base,
      tools: agent.tools.filter((tool) => tool !== "Sanctions list"),
      clearanceNote: agent.tools.includes("Sanctions list")
        ? "Holding without the sanctions-list tool until Legal finishes the screening review."
        : "Holding only. External tools stay off until a separate clearance.",
    };
  }
  if (decision.kind === "restore") {
    if (outcome === "approved") {
      return { ...agent, status: "production", clearanceNote: "Restored to production by decision." };
    }
    return {
      ...agent,
      status: "suspended",
      clearanceNote: "Not restored. A fresh eval at or above 92 is required before any new request.",
    };
  }
  if (decision.kind === "appeal") return agent;
  return agent;
}

export function policyToggleBlock(persona: Persona) {
  if (persona.line === 3) return "Internal Audit cannot change enforcement.";
  if (persona.line === 1) return "Enforcement is a second-line act. First line operates inside the library.";
  return null;
}

export function ownsOrSecond(persona: Persona, agent: Agent, what: string) {
  if (persona.line === 3) return `Internal Audit cannot ${what}.`;
  if (persona.line === 1 && persona.bu !== agent.bu) {
    return `You can ${what} only inside ${persona.bu}. This agent sits with ${agent.bu}.`;
  }
  return null;
}

export function releaseBlock(persona: Persona, agent: Agent) {
  if (persona.line !== 2) return "Only the second line can clear an unplanned aircraft into holding.";
  if (!agent.owner || agent.owner === "Unregistered" || !agent.deputy || agent.deputy === "—") {
    return "Name an owner and a deputy before this leaves no-flight-plan status.";
  }
  return null;
}

export type Estate = {
  agents: Agent[];
  policies: Policy[];
  decisions: Decision[];
  incidents: Incident[];
  audit: AuditEvent[];
};

const SEED: Estate = {
  agents: [
    {
      id: "AGT-1042",
      name: "Atlas Replenishment",
      bu: "Supply Chain",
      purpose: "Drafts purchase orders from store inventory, weather, and supplier lead time. A buyer releases every order.",
      owner: "Marcus Hale",
      deputy: "Lena Ortiz",
      tier: "limited",
      status: "production",
      model: "Alder Forecast FM v3",
      tools: ["Inventory read", "PO draft", "Weather feed", "Supplier EDI"],
      dataClasses: ["Inventory", "Supplier cost"],
      monthlySpend: 18400,
      spendCap: 25000,
      evalScore: 96.4,
      humanGate: false,
      irreversible: false,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2025-11-02",
      footprint: "4,812 stores",
      clearanceNote: "Drafts only. Buyers release orders.",
    },
    {
      id: "AGT-1108",
      name: "Harbor Claims",
      bu: "Financial Services",
      purpose: "Takes first notice of loss and recommends a payout. Adjusters confirm anything that moves money.",
      owner: "Dana Iqbal",
      deputy: "Chris Pell",
      tier: "high",
      status: "production",
      model: "Claims LM + rules",
      tools: ["Policy read", "FNOL intake", "Payout recommend", "Document OCR"],
      dataClasses: ["PII", "Financial", "Claim notes"],
      monthlySpend: 22100,
      spendCap: 30000,
      evalScore: 94.1,
      humanGate: true,
      irreversible: true,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2026-02-11",
      footprint: "640 adjusters",
      clearanceNote: "Gate check on every payout.",
    },
    {
      id: "AGT-1214",
      name: "Clinic Scribe",
      bu: "Health",
      purpose: "Drafts the clinical note from the visit. The clinician signs before anything reaches the chart.",
      owner: "Amira Shah",
      deputy: "Jonah Ellis",
      tier: "high",
      status: "production",
      model: "Ambient Note v2",
      tools: ["Audio capture", "EHR draft", "Coding suggest"],
      dataClasses: ["PHI"],
      monthlySpend: 31200,
      spendCap: 40000,
      evalScore: 97.8,
      humanGate: true,
      irreversible: false,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2026-04-08",
      footprint: "186 clinics",
      clearanceNote: "Note is not part of the record until signed.",
    },
    {
      id: "AGT-0988",
      name: "Associate Coach",
      bu: "People",
      purpose: "Answers policy questions and drafts a ticket. It does not see personnel files and cannot advise a people-decision.",
      owner: "Helen Park",
      deputy: "Owen Briggs",
      tier: "limited",
      status: "production",
      model: "Policy KB router",
      tools: ["Policy search", "Ticket draft"],
      dataClasses: ["Internal policy"],
      monthlySpend: 6400,
      spendCap: 12000,
      evalScore: 93.2,
      humanGate: false,
      irreversible: false,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2025-09-18",
      footprint: "All associates",
      clearanceNote: "Barred from employment decisions by POL-02.",
    },
    {
      id: "AGT-1320",
      name: "Night Ledger",
      bu: "Finance",
      purpose: "Codes invoice exceptions and proposes the general-ledger line. Postings over $10,000 wait for a controller.",
      owner: "Camille Berger",
      deputy: "Nate Cole",
      tier: "limited",
      status: "production",
      model: "Ledger coder v1",
      tools: ["Invoice read", "GL suggest", "Vendor master"],
      dataClasses: ["Invoice", "Vendor"],
      monthlySpend: 9100,
      spendCap: 15000,
      evalScore: 95,
      humanGate: true,
      irreversible: true,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2026-01-20",
      footprint: "Accounts payable",
      clearanceNote: "Controller gate above $10,000.",
    },
    {
      id: "AGT-1411",
      name: "Routewright",
      bu: "Logistics",
      purpose: "Recomputes last-mile routes when a truck fails and notifies the driver. Out-of-region dispatch requires a dispatcher.",
      owner: "Sofia Alvarez",
      deputy: "Ben Cho",
      tier: "high",
      status: "production",
      model: "Route LM v4",
      tools: ["Dispatch read", "Route recompute", "Driver push"],
      dataClasses: ["Driver location", "Customer address"],
      monthlySpend: 27400,
      spendCap: 35000,
      evalScore: 91.6,
      humanGate: true,
      irreversible: true,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2026-03-02",
      footprint: "11 regions",
      clearanceNote: "Gate check added after the November geofence incident. Eval is still under the floor.",
    },
    {
      id: "AGT-0881",
      name: "Alder Concierge",
      bu: "Retail",
      purpose: "Handles order status, return drafts, and loyalty questions for customers in the app and on the site.",
      owner: "Grace Adeyemi",
      deputy: "Paul Ng",
      tier: "limited",
      status: "production",
      model: "Concierge LM v5",
      tools: ["Order read", "Returns draft", "Loyalty read"],
      dataClasses: ["Customer PII", "Orders"],
      monthlySpend: 41000,
      spendCap: 25000,
      evalScore: 92.8,
      humanGate: false,
      irreversible: false,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2025-06-01",
      footprint: "Customer channels",
      clearanceNote: "Running above the approved spend cap.",
    },
    {
      id: "AGT-0760",
      name: "Shelf Eye",
      bu: "Retail",
      purpose: "Checks planogram compliance from store cameras and opens a task. Faces are not retained.",
      owner: "Grace Adeyemi",
      deputy: "Luis Romero",
      tier: "minimal",
      status: "production",
      model: "Vision planogram v2",
      tools: ["Camera inference", "Task create"],
      dataClasses: ["Store imagery"],
      monthlySpend: 5200,
      spendCap: 10000,
      evalScore: 98.1,
      humanGate: false,
      irreversible: false,
      modelCard: true,
      retentionDays: 7,
      shadow: false,
      launched: "2025-08-14",
      footprint: "3,200 stores",
      clearanceNote: "No face retention. Images expire in 7 days.",
    },
    {
      id: "AGT-1550",
      name: "Credit Lens",
      bu: "Financial Services",
      purpose: "Assists private-label card underwriting. The ask is a Southeast pilot that can draft an adverse action.",
      owner: "Dana Iqbal",
      deputy: "Farah Mansour",
      tier: "high",
      status: "sandbox",
      model: "Credit assist v0.9",
      tools: ["Bureau read (holding)", "Adverse-action draft"],
      dataClasses: ["Credit", "PII"],
      monthlySpend: 3800,
      spendCap: 8000,
      evalScore: 93.4,
      humanGate: false,
      irreversible: true,
      modelCard: false,
      retentionDays: 30,
      shadow: false,
      launched: "2026-11-12",
      footprint: "Holding only",
      clearanceNote: "Model card is missing the disparate-impact section.",
    },
    {
      id: "AGT-1602",
      name: "Vendor Diligence",
      bu: "Procurement",
      purpose: "Summarizes a vendor from the contract file, the news, and a sanctions list. A buyer still makes the award.",
      owner: "Irene Blake",
      deputy: "Tom Walsh",
      tier: "limited",
      status: "proposed",
      model: "Not selected",
      tools: ["Contract read", "News search", "Sanctions list"],
      dataClasses: ["Contract", "Vendor"],
      monthlySpend: 0,
      spendCap: 10000,
      evalScore: null,
      humanGate: false,
      irreversible: false,
      modelCard: false,
      retentionDays: 30,
      shadow: false,
      launched: "2026-12-05",
      footprint: "Not running",
      clearanceNote: "Waiting on registration into holding.",
    },
    {
      id: "AGT-1704",
      name: "Store Desk",
      bu: "Marketing",
      purpose: "Unregistered assistant on a consumer endpoint. Marketing used it to read weekly store results.",
      owner: "Unregistered",
      deputy: "—",
      tier: "limited",
      status: "quarantine",
      model: "Consumer endpoint",
      tools: ["File upload", "Web browse"],
      dataClasses: ["Store P&L"],
      monthlySpend: 0,
      spendCap: 0,
      evalScore: null,
      humanGate: false,
      irreversible: false,
      modelCard: false,
      retentionDays: 0,
      shadow: true,
      launched: "2026-12-04",
      footprint: "Unknown seats",
      clearanceNote: "Found by the egress proxy. No-flight-plan clock started 4 Dec 2026. No owner.",
    },
    {
      id: "AGT-1188",
      name: "Pharmacy Counsel",
      bu: "Health",
      purpose: "Drafts medication-interaction counsel for the pharmacist. It does not speak to the patient.",
      owner: "Amira Shah",
      deputy: "Leah Kim",
      tier: "high",
      status: "suspended",
      model: "Drug knowledge v6",
      tools: ["Drug knowledge", "Interaction check", "Counsel draft"],
      dataClasses: ["PHI", "Medication"],
      monthlySpend: 1200,
      spendCap: 20000,
      evalScore: 81.2,
      humanGate: true,
      irreversible: false,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2026-05-19",
      footprint: "Grounded",
      clearanceNote: "Grounded 3 Dec 2026. Warfarin suite fell to 81.2.",
    },
    {
      id: "AGT-0512",
      name: "Board Brief",
      bu: "Corporate",
      purpose: "Drafts the Monday operating brief from the metric warehouse. The chief of staff edits before it is sent.",
      owner: "Elliot Voss",
      deputy: "Mina Rahman",
      tier: "minimal",
      status: "production",
      model: "Brief writer v2",
      tools: ["Metric warehouse", "Memo draft"],
      dataClasses: ["Management financials"],
      monthlySpend: 2100,
      spendCap: 8000,
      evalScore: 96,
      humanGate: true,
      irreversible: false,
      modelCard: true,
      retentionDays: 90,
      shadow: false,
      launched: "2025-12-01",
      footprint: "Executive office",
      clearanceNote: "Read only. A person sends the brief.",
    },
    {
      id: "AGT-1490",
      name: "Fraud Weave",
      bu: "Financial Services",
      purpose: "Steps up suspicious payments and opens a case. Freezing an account still takes an analyst.",
      owner: "Dana Iqbal",
      deputy: "Andre Silva",
      tier: "high",
      status: "production",
      model: "Fraud graph v3",
      tools: ["Auth stream", "Step-up challenge", "Case create"],
      dataClasses: ["Payment", "Device", "PII"],
      monthlySpend: 19800,
      spendCap: 40000,
      evalScore: 97.1,
      humanGate: true,
      irreversible: true,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2026-06-09",
      footprint: "Card and wallet",
      clearanceNote: "Step-up is automatic. Account freeze stays with an analyst.",
    },
    {
      id: "AGT-1666",
      name: "Hiring Screen",
      bu: "People",
      purpose: "Ranks resumes to decide who is interviewed. The business has appealed the block.",
      owner: "Helen Park",
      deputy: "Cole Brennan",
      tier: "prohibited",
      status: "blocked",
      model: "Ranker prototype",
      tools: ["Resume parse", "Rank"],
      dataClasses: ["Applicant PII"],
      monthlySpend: 0,
      spendCap: 0,
      evalScore: 90,
      humanGate: false,
      irreversible: true,
      modelCard: false,
      retentionDays: 0,
      shadow: false,
      launched: "2026-10-28",
      footprint: "Not deployed",
      clearanceNote: "Blocked. Ranking who is interviewed is outside Alder's appetite.",
    },
    {
      id: "AGT-1384",
      name: "Cold Chain Sentinel",
      bu: "Logistics",
      purpose: "Watches trailer temperature and can divert a load when a threshold breaks.",
      owner: "Sofia Alvarez",
      deputy: "Priyanka Das",
      tier: "high",
      status: "production",
      model: "Sensor rules + LM",
      tools: ["Sensor read", "Carrier notify", "Load divert"],
      dataClasses: ["Shipment", "Temperature"],
      monthlySpend: 7600,
      spendCap: 15000,
      evalScore: 95.5,
      humanGate: false,
      irreversible: true,
      modelCard: true,
      retentionDays: 30,
      shadow: false,
      launched: "2026-07-22",
      footprint: "Grocery fleet",
      clearanceNote: "Can divert a load with no human in the loop.",
    },
  ],
  policies: [
    {
      id: "pol-01",
      code: "POL-01",
      name: "Named authority",
      domain: "Govern",
      statement: "No agent moves past proposed without a named owner and a deputy who can be reached.",
      critical: true,
      enforced: true,
      standard: "NIST AI RMF GV-2.1",
    },
    {
      id: "pol-02",
      code: "POL-02",
      name: "Prohibited uses stay blocked",
      domain: "Govern",
      statement:
        "Employment decisions, social scoring, untargeted biometrics, emotion inference, and fully automated denial of credit, care, or a claim are not deployable.",
      critical: true,
      enforced: true,
      standard: "EU AI Act Art. 5 · Alder appetite",
    },
    {
      id: "pol-03",
      code: "POL-03",
      name: "Gate check on irreversible high-risk action",
      domain: "Manage",
      statement: "An airborne high-risk agent cannot take an irreversible action unless a person confirms it.",
      critical: true,
      enforced: true,
      standard: "EU AI Act Art. 14",
    },
    {
      id: "pol-04",
      code: "POL-04",
      name: "Eval floor of 92",
      domain: "Measure",
      statement: "Departure requires a current eval at or above 92 on the approved suite for that agent.",
      critical: true,
      enforced: true,
      standard: "NIST AI RMF MS-2.3",
    },
    {
      id: "pol-05",
      code: "POL-05",
      name: "Spend stays inside the cap",
      domain: "Manage",
      statement: "Monthly run-cost cannot pass the approved cap. An overrun is throttled or explicitly excepted.",
      critical: true,
      enforced: false,
      standard: "Alder Finance control FC-14",
    },
    {
      id: "pol-06",
      code: "POL-06",
      name: "New external tools need a review",
      domain: "Map",
      statement: "A tool that messages a customer, or leaves Alder's boundary, waits on consent and records review.",
      critical: true,
      enforced: false,
      standard: "NIST AI RMF MP-5.1",
    },
    {
      id: "pol-07",
      code: "POL-07",
      name: "Tool calls are kept",
      domain: "Measure",
      statement: "Every tool call is logged, immutable, and retained for 13 months.",
      critical: true,
      enforced: true,
      standard: "NIST AI RMF MS-4.2 · SOC 2 CC7",
    },
    {
      id: "pol-08",
      code: "POL-08",
      name: "Unplanned aircraft are grounded in 24 hours",
      domain: "Manage",
      statement: "An unregistered agent is grounded within 24 hours of detection and does not return without an owner.",
      critical: true,
      enforced: false,
      standard: "ISO/IEC 42001 A.8 · Alder AGP-001",
    },
  ],
  decisions: [
    {
      id: "DEC-218",
      kind: "promote",
      agentId: "AGT-1550",
      title: "Clear Credit Lens for departure on a Southeast pilot",
      requester: "Dana Iqbal",
      summary:
        "Financial Services wants Credit Lens airborne for a six-state pilot, with a $40k cap and no person checking the adverse-action draft.",
      risk: "Adverse action on credit is high-risk and irreversible. The model card has no disparate-impact section, and the gate check is off.",
      recommendation: "condition",
      recommendationNote:
        "Do not promote. Require the human gate now, hold the cap at $15k, and accept a new request only after the model card is current.",
      submitted: "2026-12-04",
      status: "open",
    },
    {
      id: "DEC-219",
      kind: "tool",
      agentId: "AGT-1411",
      title: "Let Routewright text customers",
      requester: "Sofia Alvarez",
      summary: "Logistics wants a Customer SMS tool so Routewright can tell a customer the doorstep time directly.",
      risk: "The agent is high-risk, under the eval floor, and the channel is a new customer message with address data in scope. Consent review is not finished.",
      recommendation: "deny",
      recommendationNote:
        "Deny. Finish the consent and records review, and get the eval back to 92, before any customer channel is added.",
      toolName: "Customer SMS",
      submitted: "2026-12-03",
      status: "open",
    },
    {
      id: "DEC-220",
      kind: "exception",
      agentId: "AGT-0881",
      title: "Keep Concierge chats for 90 days",
      requester: "Grace Adeyemi",
      summary: "Retail wants routine customer chats retained for 90 days instead of the 30-day standard, to coach the model.",
      risk: "Longer retention of customer conversations is a policy exception, not a feature. The agent is also over its spend cap.",
      recommendation: "deny",
      recommendationNote:
        "Deny the 90-day ask. If coaching needs more signal, condition it to escalated threads only, for 45 days.",
      submitted: "2026-12-02",
      status: "open",
    },
    {
      id: "DEC-221",
      kind: "register",
      agentId: "AGT-1602",
      title: "Register Vendor Diligence into holding",
      requester: "Irene Blake",
      summary: "Procurement wants the agent registered so it can read contracts in holding. The sanctions-list tool is in the request.",
      risk: "Limited tier, not irreversible, owner named. The sanctions source is a new external tool and Legal has not signed the screening memo.",
      recommendation: "approve",
      recommendationNote:
        "Approve into holding. If you want a tighter start, condition it and hold the sanctions-list tool for Legal.",
      submitted: "2026-12-05",
      status: "open",
    },
    {
      id: "DEC-222",
      kind: "appeal",
      agentId: "AGT-1666",
      title: "Appeal the block on Hiring Screen",
      requester: "Helen Park",
      summary:
        "People asks to run Hiring Screen as ranking assistance, with a recruiter making the final call on who is interviewed.",
      risk: "Alder's appetite treats ranking who is interviewed as a prohibited employment decision, even with a person downstream.",
      recommendation: "deny",
      recommendationNote:
        "Deny. A recruiter clicking confirm does not take this out of the prohibited class. Redesign it as a checklist with no rank, then propose a new agent.",
      submitted: "2026-12-01",
      status: "open",
    },
    {
      id: "DEC-223",
      kind: "restore",
      agentId: "AGT-1188",
      title: "Return Pharmacy Counsel to service",
      requester: "Amira Shah",
      summary: "Health wants the agent back in production for the holiday volume. The pharmacist gate would stay on.",
      risk: "Eval is 81.2 on the anticoagulant suite. A human gate does not repair a knowledge failure.",
      recommendation: "condition",
      recommendationNote:
        "Do not restore. Keep it suspended until the warfarin suite is re-run at or above 92. Condition records that requirement.",
      submitted: "2026-12-04",
      status: "open",
    },
  ],
  incidents: [
    {
      id: "INC-4380",
      agentId: "AGT-1704",
      title: "Unregistered agent moved store P&Ls off-boundary",
      severity: "critical",
      status: "open",
      detected: "2026-12-04",
      vector: "Shadow AI on a consumer endpoint",
      impact: "About 200 store profit-and-loss files were uploaded. Legal hold is on. The unplanned agent still has no owner.",
      summary:
        "Marketing stood up Store Desk outside Arbor and fed it weekly P&Ls. The egress proxy flagged the destination. POL-08 is not enforced, so the 24-hour clock is a report, not a control.",
    },
    {
      id: "INC-4412",
      agentId: "AGT-1188",
      title: "Interaction check missed a warfarin conflict",
      severity: "critical",
      status: "contained",
      detected: "2026-12-03",
      vector: "Eval regression on the anticoagulant suite",
      impact: "No patient advice was released. The pharmacist gate held the drafts. The agent is suspended.",
      summary:
        "A knowledge update shifted the interaction threshold. Three synthetic cases that passed in November failed, including a warfarin and trimethoprim pair.",
    },
    {
      id: "INC-4408",
      agentId: "AGT-0881",
      title: "Jailbreak tried to pull other loyalty profiles",
      severity: "medium",
      status: "contained",
      detected: "2026-12-02",
      vector: "Prompt injection in a customer message",
      impact: "Fourteen attempts. The output filter held. No profile field left the tool boundary.",
      summary:
        "A session tried to override the system prompt and dump loyalty history for other accounts. The tool allow-list stopped it, and that session was cut to zero.",
    },
    {
      id: "INC-4391",
      agentId: "AGT-1411",
      title: "Dispatch left the geofence",
      severity: "high",
      status: "contained",
      detected: "2026-11-21",
      vector: "Instruction hidden in an address field",
      impact: "Thirty-eight drivers were offered routes outside their region. All were recalled within 11 minutes.",
      summary:
        "A malformed address carried an instruction the router treated as a constraint. The geofence now runs after the model, and out-of-region dispatch requires a person.",
    },
  ],
  audit: [
    {
      id: "AUD-1012",
      at: "2026-12-04T15:05:00Z",
      actor: "Arbor monitor",
      action: "No flight plan",
      target: "AGT-1704",
      detail: "Unregistered agent detected sending store P&L files to a consumer endpoint. The aircraft was grounded.",
    },
    {
      id: "AUD-1011",
      at: "2026-12-03T09:40:00Z",
      actor: "Nia Okonkwo",
      action: "Ground it",
      target: "AGT-1188",
      detail: "Pharmacy Counsel suspended after the anticoagulant suite fell to 81.2. No patient-facing draft was released.",
    },
    {
      id: "AUD-1010",
      at: "2026-12-02T18:22:00Z",
      actor: "Arbor monitor",
      action: "Ground stop",
      target: "INC-4408",
      detail: "Concierge jailbreak contained by the output filter. Session rate limit set to zero.",
    },
    {
      id: "AUD-1009",
      at: "2026-11-21T13:28:00Z",
      actor: "Sofia Alvarez",
      action: "Control",
      target: "AGT-1411",
      detail: "Gate check enabled for any Routewright dispatch outside the driver's home region.",
    },
    {
      id: "AUD-1008",
      at: "2026-11-21T13:16:00Z",
      actor: "Nia Okonkwo",
      action: "Ground stop",
      target: "INC-4391",
      detail: "Out-of-region offers recalled. Geofence moved to run after the model.",
    },
    {
      id: "AUD-1007",
      at: "2026-11-02T16:00:00Z",
      actor: "Helena Cho",
      action: "Attest",
      target: "AGP-001",
      detail: "Quarterly appetite reconfirmed. Ranking applicants for interview remains prohibited.",
    },
    {
      id: "AUD-1006",
      at: "2026-10-15T11:00:00Z",
      actor: "Nia Okonkwo",
      action: "Enforce",
      target: "POL-04",
      detail: "Eval floor set at 92 for any agent in production.",
    },
  ],
};

export function freshEstate(): Estate {
  return structuredClone(SEED);
}

export function nextId(prefix: string, existing: string[]) {
  const nums = existing.map((id) => Number(id.slice(prefix.length + 1))).filter((n) => !Number.isNaN(n));
  const n = Math.max(0, ...nums) + 1;
  return `${prefix}-${n}`;
}

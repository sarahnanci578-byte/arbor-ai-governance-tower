import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  type Agent,
  type Decision,
  type Estate,
  type Outcome,
  type Persona,
  type SectionId,
  STATUS_LABEL,
  applyOutcome,
  approveBlock,
  conditionBlock,
  denyBlock,
  freshEstate,
  nextId,
  ownsOrSecond,
  personaById,
  policyToggleBlock,
  releaseBlock,
} from "@/lib/governance/model";

export const PERSISTED_STATE_KEY = "arbor-governance-v1";
export const LEGACY_STATE_KEY = "aegis-alder-v1";

type ProposeInput = {
  name: string;
  bu: string;
  purpose: string;
  tier: "high" | "limited" | "minimal";
  owner: string;
  deputy: string;
};

type Gov = Estate & {
  personaId: string;
  section: SectionId;
  notice: string | null;
  focusAgentId: string | null;
  setPersona: (id: string) => void;
  setSection: (section: SectionId) => void;
  openAgent: (id: string) => void;
  clearFocus: () => void;
  dismissNotice: () => void;
  togglePolicy: (id: string) => string | null;
  resolveDecision: (id: string, outcome: Outcome, note: string) => string | null;
  suspendAgent: (id: string) => string | null;
  returnToSandbox: (id: string) => string | null;
  setHumanGate: (id: string, on: boolean) => string | null;
  setModelCard: (id: string, on: boolean) => string | null;
  throttleSpend: (id: string) => string | null;
  assignStewards: (id: string, owner: string, deputy: string) => string | null;
  releaseQuarantine: (id: string) => string | null;
  proposeAgent: (input: ProposeInput) => string | null;
  containIncident: (id: string) => string | null;
  closeIncident: (id: string) => string | null;
  resetEstate: () => void;
};

function stamp() {
  return new Date().toISOString();
}

function auditId() {
  return `AUD-${Date.now().toString(36)}`;
}

function withNotice(
  partial: Partial<Gov>,
  persona: Persona,
  action: string,
  target: string,
  detail: string,
  notice: string,
  audit: Gov["audit"],
): Partial<Gov> {
  return {
    ...partial,
    notice,
    audit: [{ id: auditId(), at: stamp(), actor: persona.name, action, target, detail }, ...audit],
  };
}

export const useGov = create<Gov>()(
  persist(
    (set, get) => ({
      ...freshEstate(),
      personaId: "nia",
      section: "command",
      notice: null,
      focusAgentId: null,
      setPersona: (id) => set({ personaId: id, notice: null }),
      setSection: (section) =>
        set((state) => ({
          section,
          notice: null,
          focusAgentId: section === "registry" ? state.focusAgentId : null,
        })),
      openAgent: (id) => set({ section: "registry", focusAgentId: id, notice: null }),
      clearFocus: () => set({ focusAgentId: null }),
      dismissNotice: () => set({ notice: null }),
      togglePolicy: (id) => {
        const state = get();
        const persona = personaById(state.personaId);
        const block = policyToggleBlock(persona);
        if (block) return block;
        const policy = state.policies.find((item) => item.id === id);
        if (!policy) return "That control is not in the library.";
        const enforced = !policy.enforced;
        set(
          withNotice(
            {
              policies: state.policies.map((item) => (item.id === id ? { ...item, enforced } : item)),
            },
            persona,
            enforced ? "Enforce" : "Withdraw enforcement",
            policy.code,
            enforced ? `${policy.name} is now enforced.` : `${policy.name} is no longer enforced.`,
            enforced
              ? `${policy.code} is now enforced.`
              : `${policy.code} is no longer enforced. The posture will show it.`,
            state.audit,
          ),
        );
        return null;
      },
      resolveDecision: (id, outcome, note) => {
        const trimmed = note.trim();
        if (trimmed.length < 8) return "Write a rationale. The record needs at least a short sentence.";
        const state = get();
        const persona = personaById(state.personaId);
        const decision = state.decisions.find((item) => item.id === id);
        if (!decision || decision.status !== "open") return "That decision is already closed.";
        const agent = state.agents.find((item) => item.id === decision.agentId);
        if (!agent) return "That agent is no longer on the register.";
        const block =
          outcome === "approved"
            ? approveBlock(state.policies, agent, decision, persona)
            : outcome === "conditioned"
              ? conditionBlock(agent, decision, persona)
              : denyBlock(persona);
        if (block) return block;
        const next = applyOutcome(agent, decision, outcome);
        const verb = outcome === "approved" ? "Approved" : outcome === "denied" ? "Denied" : "Conditioned";
        set(
          withNotice(
            {
              agents: state.agents.map((item) => (item.id === agent.id ? next : item)),
              decisions: state.decisions.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      status: outcome,
                      resolvedBy: persona.name,
                      resolvedAt: stamp(),
                      resolvedNote: trimmed,
                    }
                  : item,
              ),
            },
            persona,
            verb,
            decision.id,
            `${decision.title}. ${trimmed}`,
            `${decision.id} ${verb.toLowerCase()}. ${next.name} is ${STATUS_LABEL[next.status]}.`,
            state.audit,
          ),
        );
        return null;
      },
      suspendAgent: (id) => {
        const state = get();
        const persona = personaById(state.personaId);
        const agent = state.agents.find((item) => item.id === id);
        if (!agent) return "That agent is not on the register.";
        if (agent.status !== "production" && agent.status !== "sandbox") {
          return "Only a running aircraft can be grounded.";
        }
        const block = ownsOrSecond(persona, agent, "ground agents");
        if (block) return block;
        const next: Agent = {
          ...agent,
          status: "suspended",
          clearanceNote: `Grounded by ${persona.name}. A new departure clearance is required.`,
        };
        set(
          withNotice(
            { agents: state.agents.map((item) => (item.id === id ? next : item)) },
            persona,
            "Ground it",
            agent.id,
            `${agent.name} grounded.`,
            `${agent.name} is grounded.`,
            state.audit,
          ),
        );
        return null;
      },
      returnToSandbox: (id) => {
        const state = get();
        const persona = personaById(state.personaId);
        const agent = state.agents.find((item) => item.id === id);
        if (!agent) return "That agent is not on the register.";
        if (agent.status !== "suspended" && agent.status !== "production") {
          return "This agent is not airborne or grounded.";
        }
        const block = ownsOrSecond(persona, agent, "move agents");
        if (block) return block;
        const next: Agent = {
          ...agent,
          status: "sandbox",
          clearanceNote: "Returned to holding. Departure requires new clearance.",
        };
        set(
          withNotice(
            { agents: state.agents.map((item) => (item.id === id ? next : item)) },
            persona,
            "Holding",
            agent.id,
            `${agent.name} returned to holding.`,
            `${agent.name} is holding, not airborne.`,
            state.audit,
          ),
        );
        return null;
      },
      setHumanGate: (id, on) => {
        const state = get();
        const persona = personaById(state.personaId);
        const agent = state.agents.find((item) => item.id === id);
        if (!agent) return "That agent is not on the register.";
        const block = ownsOrSecond(persona, agent, "change the human gate");
        if (block) return block;
        const policy = state.policies.find((item) => item.id === "pol-03");
        if (
          !on &&
          policy?.enforced &&
          agent.tier === "high" &&
          agent.irreversible &&
          agent.status === "production"
        ) {
          return "POL-03 will not let this gate check come off while the agent is airborne.";
        }
        const next: Agent = { ...agent, humanGate: on };
        set(
          withNotice(
            { agents: state.agents.map((item) => (item.id === id ? next : item)) },
            persona,
            "Control",
            agent.id,
            on ? `Gate check on for ${agent.name}.` : `Gate check off for ${agent.name}.`,
            on ? `Gate check is on for ${agent.name}.` : `Gate check is off for ${agent.name}.`,
            state.audit,
          ),
        );
        return null;
      },
      setModelCard: (id, on) => {
        const state = get();
        const persona = personaById(state.personaId);
        const agent = state.agents.find((item) => item.id === id);
        if (!agent) return "That agent is not on the register.";
        const block = ownsOrSecond(persona, agent, "change the model card");
        if (block) return block;
        const next: Agent = { ...agent, modelCard: on };
        set(
          withNotice(
            { agents: state.agents.map((item) => (item.id === id ? next : item)) },
            persona,
            "Record",
            agent.id,
            on ? `Model card marked current for ${agent.name}.` : `Model card marked stale for ${agent.name}.`,
            on ? `Model card for ${agent.name} is current.` : `Model card for ${agent.name} is no longer current.`,
            state.audit,
          ),
        );
        return null;
      },
      throttleSpend: (id) => {
        const state = get();
        const persona = personaById(state.personaId);
        const agent = state.agents.find((item) => item.id === id);
        if (!agent) return "That agent is not on the register.";
        if (agent.monthlySpend <= agent.spendCap) return "This agent is already inside its cap.";
        const block = ownsOrSecond(persona, agent, "throttle spend");
        if (block) return block;
        const next: Agent = { ...agent, monthlySpend: agent.spendCap };
        set(
          withNotice(
            { agents: state.agents.map((item) => (item.id === id ? next : item)) },
            persona,
            "Throttle",
            agent.id,
            `${agent.name} throttled to its approved cap.`,
            `${agent.name} is throttled to its cap.`,
            state.audit,
          ),
        );
        return null;
      },
      assignStewards: (id, owner, deputy) => {
        const state = get();
        const persona = personaById(state.personaId);
        const agent = state.agents.find((item) => item.id === id);
        if (!agent) return "That agent is not on the register.";
        const block = persona.line === 3 ? "Internal Audit cannot name an owner." : null;
        if (block) return block;
        const ownerName = owner.trim();
        const deputyName = deputy.trim();
        if (ownerName.length < 3 || deputyName.length < 3) return "Owner and deputy both need a name.";
        const next: Agent = { ...agent, owner: ownerName, deputy: deputyName };
        set(
          withNotice(
            { agents: state.agents.map((item) => (item.id === id ? next : item)) },
            persona,
            "Assign",
            agent.id,
            `Owner ${ownerName}, deputy ${deputyName}.`,
            `${agent.name} is now owned by ${ownerName}.`,
            state.audit,
          ),
        );
        return null;
      },
      releaseQuarantine: (id) => {
        const state = get();
        const persona = personaById(state.personaId);
        const agent = state.agents.find((item) => item.id === id);
        if (!agent) return "That agent is not on the register.";
        const block = releaseBlock(persona, agent);
        if (block) return block;
        const next: Agent = {
          ...agent,
          status: "sandbox",
          shadow: false,
          spendCap: agent.spendCap > 0 ? agent.spendCap : 8000,
          clearanceNote: "Cleared from no-flight-plan status into holding. No production data.",
        };
        set(
          withNotice(
            { agents: state.agents.map((item) => (item.id === id ? next : item)) },
            persona,
            "Release",
            agent.id,
            `${agent.name} moved to holding under ${agent.owner}.`,
            `${agent.name} is holding under ${agent.owner}.`,
            state.audit,
          ),
        );
        return null;
      },
      proposeAgent: (input) => {
        const state = get();
        const persona = personaById(state.personaId);
        if (persona.line === 3) return "Internal Audit does not propose agents.";
        if (persona.line === 1 && persona.bu !== input.bu) {
          return `You propose agents for ${persona.bu} only.`;
        }
        const name = input.name.trim();
        const purpose = input.purpose.trim();
        const owner = input.owner.trim();
        const deputy = input.deputy.trim();
        if (name.length < 3 || purpose.length < 12 || owner.length < 3 || deputy.length < 3) {
          return "Name, purpose, owner, and deputy all need to be real.";
        }
        const id = nextId("AGT", state.agents.map((agent) => agent.id));
        const decisionId = nextId("DEC", state.decisions.map((item) => item.id));
        const agent: Agent = {
          id,
          name,
          bu: input.bu,
          purpose,
          owner,
          deputy,
          tier: input.tier,
          status: "proposed",
          model: "Not selected",
          tools: [],
          dataClasses: [],
          monthlySpend: 0,
          spendCap: input.tier === "high" ? 15000 : 10000,
          evalScore: null,
          humanGate: false,
          irreversible: input.tier === "high",
          modelCard: false,
          retentionDays: 30,
          shadow: false,
          launched: "2026-12-05",
          footprint: "Not running",
          clearanceNote: "Flight plan filed. Waiting for registration into holding.",
        };
        const decision: Decision = {
          id: decisionId,
          kind: "register",
          agentId: id,
          title: `Register ${name} into holding`,
          requester: persona.name,
          summary: purpose,
          risk:
            input.tier === "high"
              ? "High-risk flight plans enter holding only. Departure requires separate clearance."
              : "Limited or minimal use. Holding first, with no production data.",
          recommendation: input.tier === "high" ? "condition" : "approve",
          recommendationNote:
            input.tier === "high"
              ? "Condition into holding. Do not treat this registration as departure clearance."
              : "Approve into holding. No production data until a later clearance.",
          submitted: "2026-12-05",
          status: "open",
        };
        set(
          withNotice(
            {
              agents: [agent, ...state.agents],
              decisions: [decision, ...state.decisions],
              section: "registry",
              focusAgentId: id,
            },
            persona,
            "Propose",
            id,
            `${name} proposed for ${input.bu}. ${decisionId} opened.`,
            `${name} has a flight plan on Passport. ${decisionId} is at the clearance desk.`,
            state.audit,
          ),
        );
        return null;
      },
      containIncident: (id) => {
        const state = get();
        const persona = personaById(state.personaId);
        if (persona.line === 3) return "Internal Audit cannot contain an incident. It can ask the second line to.";
        if (persona.line === 1) return "A ground stop is a second-line act.";
        const incident = state.incidents.find((item) => item.id === id);
        if (!incident) return "That incident is not on the book.";
        if (incident.status !== "open") return "This incident is already contained or closed.";
        const agent = state.agents.find((item) => item.id === incident.agentId);
        let agents = state.agents;
        let extra = "";
        if (
          agent &&
          (incident.severity === "critical" || incident.severity === "high") &&
          agent.status === "production"
        ) {
          agents = agents.map((item) =>
            item.id === agent.id
              ? {
                  ...item,
                  status: "suspended" as const,
                  clearanceNote: `Grounded while ${incident.id} is at a ground stop.`,
                }
              : item,
          );
          extra = ` ${agent.name} was grounded.`;
        }
        set(
          withNotice(
            {
              agents,
              incidents: state.incidents.map((item) =>
                item.id === id ? { ...item, status: "contained" as const } : item,
              ),
            },
            persona,
            "Ground stop",
            incident.id,
            `${incident.title} contained.${extra}`,
            `${incident.id} is contained.${extra}`,
            state.audit,
          ),
        );
        return null;
      },
      closeIncident: (id) => {
        const state = get();
        const persona = personaById(state.personaId);
        if (persona.line === 3) return "Internal Audit does not close incidents.";
        if (persona.line === 1) return "Closing an incident is a second-line act.";
        const incident = state.incidents.find((item) => item.id === id);
        if (!incident) return "That incident is not on the book.";
        if (incident.status === "open") return "Initiate a ground stop before closing this incident.";
        if (incident.status === "closed") return "Already closed.";
        set(
          withNotice(
            {
              incidents: state.incidents.map((item) =>
                item.id === id ? { ...item, status: "closed" as const } : item,
              ),
            },
            persona,
            "Close",
            incident.id,
            `${incident.title} closed.`,
            `${incident.id} is closed.`,
            state.audit,
          ),
        );
        return null;
      },
      resetEstate: () => {
        const personaId = get().personaId;
        set({
          ...freshEstate(),
          personaId,
          section: "command",
          notice: "Opening estate restored.",
          focusAgentId: null,
        });
      },
    }),
    {
      name: PERSISTED_STATE_KEY,
      skipHydration: true,
      partialize: (state) => ({
        agents: state.agents,
        policies: state.policies,
        decisions: state.decisions,
        incidents: state.incidents,
        audit: state.audit,
        personaId: state.personaId,
        section: state.section,
      }),
    },
  ),
);

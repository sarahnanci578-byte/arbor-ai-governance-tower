import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyOutcome,
  approveBlock,
  conditionBlock,
  freshEstate,
  PERSONAS,
  postureLabel,
} from "./model.ts";

const estate = freshEstate();
const highRiskAgent = estate.agents.find((agent) => agent.tier === "high")!;
const promotion = estate.decisions.find((decision) => decision.kind === "promote")!;
const firstLine = PERSONAS.find((persona) => persona.line === 1)!;
const secondLine = PERSONAS.find((persona) => persona.line === 2)!;

test("first line cannot approve a high-risk production promotion", () => {
  assert.match(
    approveBlock(estate.policies, highRiskAgent, promotion, firstLine) ?? "",
    /First line/,
  );
});

test("production promotion is blocked below the policy evaluation floor", () => {
  const underperformingAgent = { ...highRiskAgent, evalScore: 91 };
  assert.match(
    approveBlock(estate.policies, underperformingAgent, promotion, secondLine) ?? "",
    /floor is 92/,
  );
});

test("prohibited use cannot be conditioned into service", () => {
  const prohibitedAgent = { ...highRiskAgent, tier: "prohibited" as const };
  assert.match(conditionBlock(prohibitedAgent, promotion, secondLine) ?? "", /POL-02 is absolute/);
});

test("conditioning a production promotion keeps the agent in holding with a gate check", () => {
  const conditioned = applyOutcome(highRiskAgent, promotion, "conditioned");
  assert.equal(conditioned.status, "sandbox");
  assert.equal(conditioned.humanGate, true);
  assert.ok(conditioned.spendCap <= 15000);
});

test("field status uses the existing posture score bands", () => {
  assert.equal(postureLabel(85), "Open");
  assert.equal(postureLabel(70), "Restricted");
  assert.equal(postureLabel(69), "Closed");
});

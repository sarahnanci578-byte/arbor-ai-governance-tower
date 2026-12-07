import { Kicker, Panel } from "@/components/governance/ui";

const PRINCIPLES = [
  {
    title: "Named authority",
    body: "Every agent has an owner who can be called for its outcomes, and a deputy who can be reached when the owner cannot.",
  },
  {
    title: "Least action",
    body: "Agents draft, recommend, and route. They do not decide where the law or the appetite says a person must.",
  },
  {
    title: "Evidence before scale",
    body: "No departure without an eval, a model card on high-risk uses, and a way back to holding.",
  },
  {
    title: "Data stays in its lane",
    body: "Class, purpose, and retention are enforced at the tool boundary. A slide is not a control.",
  },
  {
    title: "Exceptions expire",
    body: "An exception is a dated decision. An unplanned aircraft triggers a ground stop, not a pilot.",
  },
];

const TIERS = [
  { name: "Prohibited", body: "Not deployable. Employment ranking, social scoring, untargeted biometrics, emotion inference, fully automated denial of credit, care, or a claim." },
  { name: "High", body: "Credit, clinical, claims that move money, safety-critical logistics. Gate check on irreversible action. Model card required." },
  { name: "Limited", body: "Customer and associate assistance with a transparency duty. Logged, owned, reversible." },
  { name: "Minimal", body: "Internal productivity with no sensitive decision. Still registered. Still owned." },
];

const RACI = [
  ["Register an agent", "Accountable", "Responsible", "Consulted", "Consulted", "Informed"],
  ["Tier the use", "Consulted", "Consulted", "Accountable", "Consulted", "Informed"],
  ["Clear for departure", "Accountable", "Responsible", "Veto on high-risk", "Consulted", "Informed"],
  ["Change a runtime control", "Consulted", "Responsible", "Accountable", "Informed", "Informed"],
  ["Severity-1 incident", "Informed", "Responsible", "Accountable", "Consulted", "Informed"],
  ["Annual attestation", "Consulted", "Informed", "Responsible", "Consulted", "Accountable"],
];

const STANDARDS = [
  ["NIST AI RMF", "Govern, Map, Measure, Manage — the four rooms of this program"],
  ["EU AI Act", "Article 5 prohibitions, Article 14 human oversight, Annex III high-risk"],
  ["ISO/IEC 42001", "Management system for the estate, including third-party and shadow use"],
  ["SOC 2", "CC7 on monitoring. Tool-call logs are the evidence, kept 13 months"],
];

export function CharterView() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <Kicker>AGP-001 · Rev 4.2</Kicker>
        <h1 className="mt-1 font-display text-4xl tracking-tight md:text-5xl">Aerodrome manual</h1>
        <p className="mt-3 max-w-2xl text-base text-ink-soft">
          Alder Worldwide is the largest company by revenue on earth: retail, grocery, pharmacy, financial
          services, clinics, and the logistics network that ties them. $712 billion. 2.3 million associates.
          Agents now draft orders, notes, routes, and claims. Arbor is how the company decides which of them
          may act.
        </p>
      </div>

      <Panel>
        <Kicker>Appetite</Kicker>
        <blockquote className="mt-3 font-display text-2xl leading-snug tracking-tight text-balance md:text-3xl">
          Alder accepts limited-risk agents at scale when they are owned, logged, and reversible. Alder does
          not accept a high-risk agent that acts irreversibly without a person, any prohibited use, or any
          agent whose tools and data cannot be named.
        </blockquote>
        <p className="mt-4 text-sm text-muted">
          Residual risk above the quarterly threshold is reported to the Technology & Risk Committee. It is
          not absorbed quietly. The field status is computed from the live estate.
        </p>
      </Panel>

      <section>
        <h2 className="font-display text-2xl tracking-tight">Principles</h2>
        <ol className="mt-3 grid gap-3 md:grid-cols-2">
          {PRINCIPLES.map((principle, index) => (
            <li key={principle.title}>
              <Panel>
                <p className="font-mono text-xs text-muted">0{index + 1}</p>
                <h3 className="mt-2 text-base font-medium">{principle.title}</h3>
                <p className="mt-1 text-sm text-muted">{principle.body}</p>
              </Panel>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight">Tiers</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {TIERS.map((tier) => (
            <li key={tier.name}>
              <Panel>
                <h3 className="text-base font-medium">{tier.name}</h3>
                <p className="mt-1 text-sm text-muted">{tier.body}</p>
              </Panel>
            </li>
          ))}
        </ul>
      </section>

      <Panel>
        <h2 className="font-display text-2xl tracking-tight">Three lines</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <p className="text-xs font-medium tracking-widest text-muted uppercase">First</p>
            <p className="mt-2 text-sm">The business owner and the builder. They file plans, operate, and can ground what they own. They do not clear their own high-risk use.</p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-widest text-muted uppercase">Second</p>
            <p className="mt-2 text-sm">Arbor, reporting jointly to the Chief AI Officer and the Chief Risk Officer. Independent challenge, enforcement, and the veto.</p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-widest text-muted uppercase">Third</p>
            <p className="mt-2 text-sm">Internal Audit. It reads the evidence and tests the program. It does not approve, contain, or edit a control.</p>
          </div>
        </div>
      </Panel>

      <section>
        <h2 className="font-display text-2xl tracking-tight">Who does what</h2>
        <p className="mt-1 text-sm text-muted">Business, builder, Arbor, Legal, Audit. The board is accountable for the annual attestation.</p>
        <div className="mt-3 hidden lg:block">
          <Panel className="overflow-hidden p-0">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line">
                  {["Activity", "Business", "Builder", "Arbor", "Legal", "Audit / Board"].map((heading) => (
                    <th key={heading} className="px-3 py-3 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RACI.map((row) => (
                  <tr key={row[0]} className="border-b border-line last:border-b-0">
                    {row.map((cell, index) => (
                      <td key={`${row[0]}-${index}`} className={index === 0 ? "px-3 py-3 font-medium" : "px-3 py-3 text-muted"}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
        <ul className="mt-3 flex flex-col gap-3 lg:hidden">
          {RACI.map((row) => (
            <li key={row[0]}>
              <Panel>
                <h3 className="text-sm font-medium">{row[0]}</h3>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  {["Business", "Builder", "Arbor", "Legal", "Audit / Board"].map((label, index) => (
                    <div key={label}>
                      <dt className="text-faint">{label}</dt>
                      <dd className="text-ink-soft">{row[index + 1]}</dd>
                    </div>
                  ))}
                </dl>
              </Panel>
            </li>
          ))}
        </ul>
      </section>

      <Panel>
        <h2 className="font-display text-2xl tracking-tight">Where the program sits</h2>
        <ul className="mt-4 flex flex-col gap-3">
          {STANDARDS.map(([name, body]) => (
            <li key={name} className="grid gap-1 border-t border-line pt-3 first:border-t-0 first:pt-0 sm:grid-cols-[160px_1fr]">
              <p className="text-sm font-medium">{name}</p>
              <p className="text-sm text-muted">{body}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

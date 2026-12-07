import { useState } from "react";
import {
  BookOpen,
  Boxes,
  Gauge,
  Scale,
  ScrollText,
  Shield,
  TriangleAlert,
} from "lucide-react";
import { CommandView } from "@/components/governance/command";
import { CharterView } from "@/components/governance/charter";
import { ControlsView } from "@/components/governance/controls";
import { DecisionsView } from "@/components/governance/decisions";
import { EvidenceView } from "@/components/governance/evidence";
import { IncidentsView } from "@/components/governance/incidents";
import { RegistryView } from "@/components/governance/registry";
import { Button, cn } from "@/components/governance/ui";
import {
  type SectionId,
  lineBlurb,
  lineLabel,
  PERSONAS,
  personaById,
} from "@/lib/governance/model";
import { useGov } from "@/lib/governance/store";

const NAV: { id: SectionId; label: string; icon: typeof Gauge }[] = [
  { id: "command", label: "Field", icon: Gauge },
  { id: "registry", label: "Passport", icon: Boxes },
  { id: "decisions", label: "Clearance", icon: Scale },
  { id: "controls", label: "Airworthiness", icon: Shield },
  { id: "incidents", label: "Ground stops", icon: TriangleAlert },
  { id: "evidence", label: "Tower tape", icon: ScrollText },
  { id: "charter", label: "Manual", icon: BookOpen },
];

function PersonaSwitch({ align = "end" }: { align?: "start" | "end" }) {
  const personaId = useGov((s) => s.personaId);
  const setPersona = useGov((s) => s.setPersona);
  const persona = personaById(personaId);
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((value) => !value)}
        className={cn("min-h-11 rounded-sm px-2", align === "end" ? "text-right" : "w-full text-left")}
      >
        <span className="block text-sm font-medium text-ink">{persona.name}</span>
        <span className="block text-xs text-muted">
          {lineLabel(persona.line)} · {persona.title}
        </span>
      </button>
      {open ? (
        <>
          <button
            type="button"
            aria-label="Close role menu"
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
          />
          <div
            role="listbox"
            aria-label="Act as"
            className={cn(
              "enter absolute z-40 mt-1 w-72 rounded-xl border border-line bg-surface p-2 shadow-panel",
              align === "end" ? "right-0" : "left-0",
            )}
          >
            {PERSONAS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={item.id === persona.id}
                onClick={() => {
                  setPersona(item.id);
                  setOpen(false);
                }}
                className={cn(
                  "w-full rounded-sm px-3 py-2 text-left",
                  item.id === persona.id ? "bg-paper-2" : "hover:bg-paper",
                )}
              >
                <span className="block text-sm font-medium text-ink">{item.name}</span>
                <span className="block text-xs text-muted">
                  {lineLabel(item.line)} · {item.title}
                </span>
                <span className="mt-1 block text-xs text-ink-soft">{lineBlurb(item.line)}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function NavButton({
  id,
  label,
  icon: Icon,
  count,
  stacked,
}: {
  id: SectionId;
  label: string;
  icon: typeof Gauge;
  count?: number;
  stacked?: boolean;
}) {
  const section = useGov((s) => s.section);
  const setSection = useGov((s) => s.setSection);
  const active = section === id;
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={() => setSection(id)}
      className={cn(
        "relative flex min-h-11 shrink-0 items-center gap-2 rounded-sm text-sm",
        stacked ? "w-full px-3" : "px-3",
        active ? "bg-paper-2 font-medium text-ink" : "text-muted",
      )}
    >
      {active && stacked ? <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-accent" /> : null}
      <Icon className="size-4" aria-hidden="true" />
      <span>{label}</span>
      {count ? <span className="ml-auto text-xs tabular-nums text-ink-soft">{count}</span> : null}
    </button>
  );
}

export function Shell() {
  const section = useGov((s) => s.section);
  const notice = useGov((s) => s.notice);
  const dismissNotice = useGov((s) => s.dismissNotice);
  const decisions = useGov((s) => s.decisions);
  const incidents = useGov((s) => s.incidents);
  const resetEstate = useGov((s) => s.resetEstate);
  const [armReset, setArmReset] = useState(false);
  const openDecisions = decisions.filter((item) => item.status === "open").length;
  const openIncidents = incidents.filter((item) => item.status === "open").length;

  const countFor = (id: SectionId) => {
    if (id === "decisions") return openDecisions;
    if (id === "incidents") return openIncidents;
    return 0;
  };

  return (
    <div className="app-frame min-h-dvh">
      <aside className="z-30 hidden border-r border-line md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:px-4 md:py-6">
        <div className="px-3">
          <p className="font-display text-3xl leading-none tracking-tight text-ink">Arbor</p>
          <p className="mt-2 text-sm text-muted">AI Governance Tower</p>
          <p className="mt-1 text-xs text-faint">Alder Worldwide</p>
          <p className="mt-1 text-xs text-faint">AGP-001 · Rev 4.2</p>
        </div>
        <div className="mt-6 border-t border-line pt-4">
          <p className="px-3 text-xs font-medium tracking-widest text-faint uppercase">Acting as</p>
          <PersonaSwitch align="start" />
        </div>
        <nav className="mt-4 flex flex-col gap-1" aria-label="Program">
          {NAV.map((item) => (
            <NavButton key={item.id} {...item} count={countFor(item.id)} stacked />
          ))}
        </nav>
        <p className="mt-auto px-3 text-xs text-faint">Three lines of defense. No agent acts without an owner.</p>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line bg-paper md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-display text-2xl leading-none tracking-tight">Arbor</p>
              <p className="mt-1 text-xs text-muted">AI Governance Tower</p>
            </div>
            <PersonaSwitch />
          </div>
          <nav className="flex min-w-0 gap-1 overflow-x-auto px-3 pb-3" aria-label="Program">
            {NAV.map((item) => (
              <NavButton key={item.id} {...item} count={countFor(item.id)} />
            ))}
          </nav>
        </header>

        <main className="px-4 py-5 md:px-8 md:py-8">
          <div className="mx-auto flex min-w-0 max-w-6xl flex-col gap-5">
            {notice ? (
              <div
                role="status"
                className="enter flex items-start justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm"
              >
                <p>{notice}</p>
                <Button variant="quiet" className="min-h-11 shrink-0 px-2" onClick={dismissNotice}>
                  Dismiss
                </Button>
              </div>
            ) : null}
            {section === "command" ? <CommandView /> : null}
            {section === "registry" ? <RegistryView /> : null}
            {section === "decisions" ? <DecisionsView /> : null}
            {section === "controls" ? <ControlsView /> : null}
            {section === "incidents" ? <IncidentsView /> : null}
            {section === "evidence" ? <EvidenceView /> : null}
            {section === "charter" ? <CharterView /> : null}
            <div className="flex items-center justify-between gap-3 pt-2 text-xs text-faint">
              <p>Office of the Chief AI Officer · Technology & Risk Committee</p>
              <button
                type="button"
                className="min-h-11 shrink-0 text-muted"
                onClick={() => {
                  if (!armReset) {
                    setArmReset(true);
                    return;
                  }
                  resetEstate();
                  setArmReset(false);
                }}
              >
                {armReset ? "Confirm restore" : "Restore opening estate"}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AgentStatus, Tier } from "@/lib/governance/model";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Button({
  variant = "secondary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet" | "danger";
}) {
  return (
    <button
      type="button"
      className={cn(
        "press inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-3 text-sm font-medium disabled:opacity-40",
        variant === "primary" && "bg-accent text-accent-fg",
        variant === "secondary" && "border border-line bg-surface text-ink",
        variant === "quiet" && "text-muted hover:text-ink",
        variant === "danger" && "border border-line bg-surface text-bad",
        className,
      )}
      {...props}
    />
  );
}

type Tone = "neutral" | "ok" | "warn" | "bad" | "info";

const toneClass: Record<Tone, string> = {
  neutral: "bg-paper-2 text-ink-soft",
  ok: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-warn",
  bad: "bg-bad-bg text-bad",
  info: "bg-info-bg text-info",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium", toneClass[tone])}>
      {children}
    </span>
  );
}

export function statusTone(status: AgentStatus): Tone {
  if (status === "production") return "ok";
  if (status === "sandbox") return "info";
  if (status === "suspended") return "warn";
  if (status === "blocked" || status === "quarantine") return "bad";
  return "neutral";
}

export function tierTone(tier: Tier): Tone {
  if (tier === "prohibited") return "bad";
  if (tier === "high") return "warn";
  if (tier === "limited") return "info";
  return "neutral";
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-xl border border-line bg-surface p-4", className)}>{children}</section>;
}

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-xs font-medium tracking-widest text-muted uppercase">{children}</p>;
}

export function Meter({ value }: { value: number }) {
  const width = `${Math.max(0, Math.min(100, Math.round(value * 100)))}%`;
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-paper-2" aria-hidden="true">
      <div className="h-full rounded-full bg-accent" style={{ width }} />
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

export const controlClass =
  "w-full rounded-sm border border-line bg-paper px-3 text-sm text-ink placeholder:text-faint";

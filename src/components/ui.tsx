import Link from "next/link";
import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  hover = false,
  id,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  id?: string;
}) {
  return (
    <div id={id} className={`card ${hover ? "card-hover" : ""} ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#102447] sm:text-[1.7rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-[#3d5a80]">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?:
    | "default"
    | "success"
    | "warning"
    | "danger"
    | "electric"
    | "royal"
    | "navy"
    | "medium"
    | "pale";
}) {
  // All KPI surfaces are darker Omnirexis blues (no off-white pale cards).
  const surface =
    tone === "electric" || tone === "default" || tone === "pale"
      ? "card-electric"
      : tone === "royal" || tone === "success"
        ? "card-royal"
        : tone === "medium" || tone === "warning"
          ? "card-medium"
          : tone === "navy" || tone === "danger"
            ? "card-navy"
            : "card-electric";

  return (
    <Card className={`relative overflow-hidden p-4 sm:p-5 ${surface}`}>
      <div className="relative">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-sky-100/90">
          {label}
        </div>
        <div className="mt-2 text-2xl font-semibold tracking-tight text-white">
          {value}
        </div>
        {hint ? (
          <div className="mt-1 text-xs text-sky-100/80">{hint}</div>
        ) : null}
      </div>
    </Card>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  className?: string;
}) {
  return (
    <Link href={href} className={`btn btn-${variant} ${className}`}>
      {children}
    </Link>
  );
}

export function SubmitButton({
  children,
  variant = "primary",
  className = "",
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  className?: string;
}) {
  return (
    <button type="submit" className={`btn btn-${variant} ${className}`}>
      {children}
    </button>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required,
  placeholder,
  step,
  min,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  placeholder?: string;
  step?: string;
  min?: string | number;
}) {
  return (
    <label className="block">
      <span className="label">
        {label}
        {required ? <span className="text-sky-400"> *</span> : null}
      </span>
      <input
        className="input"
        name={name}
        type={type}
        step={step}
        min={min}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue ?? undefined}
      />
    </label>
  );
}

export function TextArea({
  label,
  name,
  defaultValue,
  rows = 3,
  placeholder,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  rows?: number;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="label">
        {label}
        {required ? <span className="text-sky-400"> *</span> : null}
      </span>
      <textarea
        className="textarea"
        name={name}
        rows={rows}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue ?? undefined}
      />
    </label>
  );
}

export function SelectField({
  label,
  name,
  defaultValue,
  options,
  required,
  emptyLabel,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  options: { value: string; label: string }[];
  required?: boolean;
  emptyLabel?: string;
}) {
  return (
    <label className="block">
      <span className="label">
        {label}
        {required ? <span className="text-sky-400"> *</span> : null}
      </span>
      <select
        className="select"
        name={name}
        required={required}
        defaultValue={defaultValue ?? ""}
      >
        {emptyLabel ? <option value="">{emptyLabel}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Badge({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "success" | "warning" | "danger" | "muted";
}) {
  const cls =
    tone === "success"
      ? "badge-success"
      : tone === "warning"
        ? "badge-warning"
        : tone === "danger"
          ? "badge-danger"
          : tone === "muted"
            ? "badge-muted"
            : "";
  return <span className={`badge ${cls}`}>{children}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="card-light px-6 py-14 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600">
        ◇
      </div>
      <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </Card>
  );
}

export function SectionTitle({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold tracking-wide text-slate-200">
        {title}
      </h2>
      {action}
    </div>
  );
}

export function AiCallout({
  title,
  children,
  kind = "recommendation",
}: {
  title: string;
  children: ReactNode;
  kind?: "confirmed" | "recommendation" | "estimate" | "assumption";
}) {
  const labels = {
    confirmed: "Confirmed CRM data",
    recommendation: "AI recommendation",
    estimate: "Estimate",
    assumption: "Assumption",
  };
  const tones = {
    confirmed: "border-emerald-500/25 bg-emerald-50",
    recommendation: "border-sky-500/25 bg-sky-50",
    estimate: "border-amber-500/25 bg-amber-50",
    assumption: "border-violet-500/25 bg-violet-50",
  };
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${tones[kind]}`}>
      <div className="mb-1 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-[#3d5a80]">
        {labels[kind]}
      </div>
      <div className="text-sm font-semibold text-[#102447]">{title}</div>
      <div className="mt-1 text-sm text-[#3d5a80]">{children}</div>
    </div>
  );
}

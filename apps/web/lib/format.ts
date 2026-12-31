import { intlLocale, type Locale } from "./i18n/config";
import { messages } from "./i18n/dictionaries";

export function formatShort(iso: string | undefined, locale: Locale): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: "Asia/Shanghai",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

export function formatDate(iso: string | undefined, locale: Locale): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

export function humanStatus(status: string, locale: Locale): string {
  return messages[locale].labels.statuses[status as keyof (typeof messages)["zh"]["labels"]["statuses"]] ?? status;
}

export function humanEntityType(type: string, locale: Locale): string {
  return messages[locale].labels.entityTypes[type as keyof (typeof messages)["zh"]["labels"]["entityTypes"]] ?? type;
}

export function statusTone(status: string): "green" | "amber" | "red" | "blue" | "" {
  if (["approved", "done", "qualified", "researched", "replied", "ordered"].includes(status)) return "green";
  if (["pending", "needs_review", "in_progress", "draft", "sampling", "quoted"].includes(status)) return "amber";
  if (["rejected", "blocked", "unqualified", "inactive"].includes(status)) return "red";
  if (["new", "todo", "researching", "contacted"].includes(status)) return "blue";
  return "";
}

function labelLookup<K extends "actors" | "capabilities" | "artifactTypes" | "relationTypes" | "models" | "owners">(
  group: K,
  value: string,
  locale: Locale
): string {
  const labels = messages[locale].labels[group] as Record<string, string | undefined>;
  return labels[value] ?? value;
}

export function humanActor(actor: string, locale: Locale): string {
  return labelLookup("actors", actor, locale);
}

export function humanOwner(owner: string, locale: Locale): string {
  return labelLookup("owners", owner, locale);
}

export function humanCapability(capability: string, locale: Locale): string {
  return labelLookup("capabilities", capability, locale);
}

export function humanArtifactType(type: string, locale: Locale): string {
  return labelLookup("artifactTypes", type, locale);
}

export function humanRelationType(type: string, locale: Locale): string {
  return labelLookup("relationTypes", type, locale);
}

export function humanModel(model: string, locale: Locale): string {
  return labelLookup("models", model, locale);
}

export function humanRisk(level: string, locale: Locale): string {
  const labels = messages[locale].labels.riskLevels as Record<string, string | undefined>;
  return labels[level] ?? level;
}

export function humanRiskTolerance(value: string, locale: Locale): string {
  const labels = messages[locale].labels.riskTolerance as Record<string, string | undefined>;
  return labels[value] ?? value;
}

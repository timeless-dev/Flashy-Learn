import type { ReportReason } from "@/lib/admin";

const intl = (type: "region" | "language") => {
  const names = new Intl.DisplayNames(["en"], { type });
  return (code: string) => {
    if (code === "unknown") return "Unknown";
    try {
      return names.of(code) ?? code;
    } catch {
      return code;
    }
  };
};

export const countryName = intl("region");
export const languageName = intl("language");
export const deviceName = (d: string) => ({ phone: "Phone", tablet: "Tablet", computer: "Computer" })[d] ?? "Unknown";
export const sourceName = (s: string) => (s === "direct" ? "Direct or unknown" : s);

export const REASONS: Record<ReportReason, string> = {
  meaning: "Wrong meaning",
  reading: "Wrong reading or sound",
  example: "Bad example",
  other: "Something else",
};

export const dateTime = (at: string) => new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
export const dateOnly = (at: string) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return hours ? `${hours}h${rest ? ` ${rest}min` : ""}` : `${rest}min`;
}
export function parseDuration(value: string): number {
  const normalized = value.trim().toLowerCase();
  const hours = /^(\d+)\s*h(?:\s*(\d{1,2})\s*(?:min)?)?$/.exec(normalized);
  const minutes = hours ? Number(hours[1]) * 60 + Number(hours[2] ?? 0) : /^\d+\s*(?:min)?$/.test(normalized) ? Number(normalized.replace(/\s*min$/, "")) : NaN;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440 || (hours?.[2] !== undefined && Number(hours[2]) > 59)) throw new Error("Informe uma duração entre 1min e 24h. Exemplo: 2h ou 2h 30min.");
  return minutes;
}

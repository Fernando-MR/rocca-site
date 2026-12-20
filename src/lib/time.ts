// Datas e horas sempre mostradas no fuso do site (Brasília ou Madri), não no do aparelho.

export function dayKey(iso: string, timeZone: string): string {
  // YYYY-MM-DD no fuso do site
  const p = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(iso),
  );
  return p;
}

export function formatTime(iso: string, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function formatDayShort(key: string, locale: string): { weekday: string; day: string } {
  const d = new Date(`${key}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(d).replace(".", "");
  const day = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(d);
  return { weekday, day };
}

export function formatDayLong(key: string, locale: string): string {
  const d = new Date(`${key}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d);
}

export function formatWhen(iso: string, timeZone: string, locale: string): string {
  return `${formatDayLong(dayKey(iso, timeZone), locale)}, ${formatTime(iso, timeZone, locale)}`;
}

export function groupByDay<T extends { starts_at: string }>(items: T[], timeZone: string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = dayKey(it.starts_at, timeZone);
    const list = map.get(k);
    if (list) list.push(it);
    else map.set(k, [it]);
  }
  return map;
}

export function todayKey(timeZone: string): string {
  return dayKey(new Date().toISOString(), timeZone);
}

export function addDays(key: string, n: number): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Link "adicionar ao Google Agenda" (não precisa de conta conectada).
export function googleCalendarLink(p: { title: string; startIso: string; endIso: string; details: string; location: string }) {
  const f = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: p.title,
    dates: `${f(p.startIso)}/${f(p.endIso)}`,
    details: p.details,
    location: p.location,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export function whatsappLink(number: string, text: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export interface ParsedDateRange {
  from?: Date;
  to?: Date;
}

export function parseDateRange(dateFrom?: string | null, dateTo?: string | null): ParsedDateRange {
  const parsed: ParsedDateRange = {};

  if (dateFrom) {
    const from = new Date(dateFrom);
    if (!Number.isNaN(from.getTime())) {
      from.setHours(0, 0, 0, 0);
      parsed.from = from;
    }
  }

  if (dateTo) {
    const to = new Date(dateTo);
    if (!Number.isNaN(to.getTime())) {
      to.setHours(23, 59, 59, 999);
      parsed.to = to;
    }
  }

  return parsed;
}

export function normalizeDay(date: Date | string) {
  return new Date(date).toISOString().slice(0, 10);
}

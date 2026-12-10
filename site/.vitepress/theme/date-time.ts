/** Calendar dates have no timezone; timestamps are displayed in the viewer's zone. */
export function formatDateTime(
  value: string,
  locales?: string | string[],
  timeZone?: string,
  dateOnly = false,
) {
  const calendarDate = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(calendarDate ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locales, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(!calendarDate && !dateOnly
      ? {
          hour: '2-digit' as const,
          minute: '2-digit' as const,
          second: '2-digit' as const,
          timeZoneName: 'short' as const,
        }
      : {}),
    timeZone: calendarDate ? 'UTC' : timeZone,
  }).format(date);
}

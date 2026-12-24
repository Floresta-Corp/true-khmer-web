import { endOfDay, format, isValid, parseISO } from "date-fns";
import type { Opportunity } from "~/features/volunteer/types";

export function isVolunteerOpportunityAvailable(
  opportunity: Opportunity,
): boolean {
  if (opportunity.endDate) {
    const endDate = parseISO(opportunity.endDate);
    if (isValid(endDate) && endOfDay(endDate).getTime() < Date.now()) {
      return false;
    }
  }

  return true;
}

export function formatVolunteerDateRange(
  startDate?: string | null,
  endDate?: string | null,
): string | null {
  const start = startDate ? parseISO(startDate) : null;
  const end = endDate ? parseISO(endDate) : null;
  const hasValidStart = start && isValid(start);
  const hasValidEnd = end && isValid(end);

  if (hasValidStart && hasValidEnd) {
    if (start.getFullYear() === end.getFullYear()) {
      return `${format(start, "MMMM d")} - ${format(end, "MMMM d, yyyy")}`;
    }

    return `${format(start, "MMMM d, yyyy")} - ${format(end, "MMMM d, yyyy")}`;
  }

  if (hasValidStart) return format(start, "MMMM d, yyyy");
  if (hasValidEnd) return format(end, "MMMM d, yyyy");
  return null;
}

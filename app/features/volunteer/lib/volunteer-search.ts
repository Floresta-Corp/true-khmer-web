/** The API rejects a longer `search`. */
export const VOLUNTEER_SEARCH_MAX_LENGTH = 300;

export function normalizeVolunteerSearch(value: string): string {
  return value.trim().slice(0, VOLUNTEER_SEARCH_MAX_LENGTH);
}

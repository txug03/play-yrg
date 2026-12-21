// Single place to switch whole features on or off. Nothing is deleted when a feature is off:
// its screens, links, notices and notifications are only hidden, and its routes redirect to Today.
// The scheduled server job mirrors these values into the database (feature_flags), which stops
// new boss rewards and coach calls on the server too. To bring a feature back, set it to true.
export const FEATURES: { bossSemanal: boolean; coachIA: boolean } = {
  bossSemanal: false,
  coachIA: false,
};

/** In-app paths that belong to a switched-off feature. */
export function isPathEnabled(path: string) {
  if (path === "/boss") return FEATURES.bossSemanal;
  if (path === "/coach") return FEATURES.coachIA;
  return true;
}

/** Achievements that only make sense while their feature is on. */
export function isAchievementVisible(id: string) {
  return id !== "boss_hunter" || FEATURES.bossSemanal;
}

/** Values the server job writes to the database. */
export function serverFeatureFlags() {
  return { boss: FEATURES.bossSemanal, coach: FEATURES.coachIA };
}

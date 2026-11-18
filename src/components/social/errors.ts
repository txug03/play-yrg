const KNOWN = ["daily_limit", "user_not_found", "username_required", "already_partnered", "already_invited", "not_friends", "partner_done", "no_partner", "not_found"];
/** Maps a server error code to a translated message key. */
export function friendErrorKey(code: string) {
  return KNOWN.includes(code) ? `social.errors.${code}` : "errors.generic";
}

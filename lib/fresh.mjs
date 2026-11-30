// Which submissions are new: for the dot on the icon (newer than the newest the panel showed) and for the notice and
// the automation (newer than the newest one notified). Pure, tested in test/fresh.test.mjs.

/** The submissions of `recent` with an id above `seen`, newest first. */
export const newerThan = (recent, seen) => (Array.isArray(recent) ? recent : []).filter((s) => Number(s?.id) > (Number(seen) || 0));

/**
 * What to notify of: the new ones since `notified`, and the id to remember. The first time (nothing remembered yet)
 * nothing is notified, so opening the extension doesn't announce every old submission.
 */
export function toNotify(recent, notified) {
  const newest = Math.max(0, ...(Array.isArray(recent) ? recent : []).map((s) => Number(s?.id) || 0));
  if (notified === undefined || notified === null) return { fresh: [], remember: newest };
  return { fresh: newerThan(recent, notified), remember: Math.max(newest, Number(notified) || 0) };
}

import { getDb } from "../db/client";
import { createRouter } from "../app";
import { accountNote, movingSummary, type AskingAccount } from "../email/templates";
import { consumeVerificationToken, findVerification } from "../email/verification";
import { captureError } from "../ops/errors";
import { claimFormsForAddresses, deliverBacklog, movableForms, type MovableForm } from "../pipeline/zero-signup";
import { escapeHtml, parseHttpUrl } from "../lib/http";
import { pageButton, renderPage, stamp } from "../pages/layout";

export const pageRoutes = createRouter();

pageRoutes.get("/thanks", (c) => {
  const back = parseHttpUrl(c.req.query("back"));
  return renderPage({
    title: "Thanks! Message sent",
    heading: "Got it. Message sent.",
    body: `${stamp("Delivered")}
<p>Thanks for getting in touch. Your message is on its way.</p>
${back ? `<p><a href="${escapeHtml(back.toString())}">← Back to ${escapeHtml(back.hostname)}</a></p>` : ""}`,
  });
});

const staleLink = () =>
  renderPage({
    status: 400,
    title: "Link expired",
    heading: "That link's gone stale.",
    body: `${stamp("Expired")}<p>Verification links last 24 hours and work once. Send a fresh one from your sendm8 dashboard.</p>`,
  });

/**
 * Who's asking, and what confirming would do. When the address has forms without an account, confirming
 * and moving them are two buttons: the page goes to whoever reads the mailbox, and the account may not be theirs.
 */
function verifyPage(token: string, email: string, account: AskingAccount, moving: MovableForm[], changed = false): Response {
  const asking = `<p>The sendm8 account <strong>${escapeHtml(account.email)}</strong>${escapeHtml(accountNote(account))} wants its form notifications sent to <strong>${escapeHtml(email)}</strong>. Whoever holds that account can read everything sent to its forms.</p>`;
  const ignore = `<p class="muted" style="margin:20px 0 0;">Don't know that account? Close this page and nothing changes.</p>`;
  const one = moving.length === 1;
  const them = one ? "it" : "them";
  const choices = moving.length
    ? `<p><strong>${movingSummary(moving)}</strong> ${one ? "is" : "are"} already set up for your address, without an account. Leave ${them} as ${one ? "it is" : "they are"}, or move ${them} into that account?</p>
<div class="actions">${pageButton("Just confirm my address", 'name="action" value="confirm"', true)}</div>
<p class="muted">Nothing moves. ${one ? "It carries" : "They carry"} on as now.</p>
<div class="actions">${pageButton(`Confirm and move ${them} to ${account.email}`, 'name="action" value="move"')}</div>
<p class="muted">Whoever holds that account can then read what's there now and whatever comes in later. Only pick this if it's your account, or someone you trust with ${them}.</p>
<input type="hidden" name="shown" value="${escapeHtml(moving.map((f) => f.id).join(","))}">`
    : `<div class="actions">${pageButton("Yep, that's me", 'name="action" value="confirm"', true)}</div>`;
  return renderPage({
    status: changed ? 409 : 200,
    title: "Confirm your email",
    heading: changed ? "Something changed. Have another look." : "Confirm your email.",
    body: `${changed ? `<p class="alert">More turned up for your address after you opened this page, so nothing has moved yet.</p>\n` : ""}${asking}
<form method="POST" action="/verify/${escapeHtml(encodeURIComponent(token))}">
${choices}
</form>
${ignore}`,
  });
}

/**
 * Verification links need a click on a button (POST) so email security scanners that
 * pre-fetch links can't verify addresses on the owner's behalf.
 */
pageRoutes.get("/verify/:token", async (c) => {
  const token = c.req.param("token");
  const found = await findVerification(getDb(c.env), token);
  if (!found) return staleLink();
  return verifyPage(token, found.address.email, found.account, await movableForms(c.env, found.address.email));
});

pageRoutes.post("/verify/:token", async (c) => {
  const db = getDb(c.env);
  const token = c.req.param("token");
  const found = await findVerification(db, token);
  if (!found) return staleLink();
  const { address, account } = found;
  const body = await c.req.parseBody();
  const moving = await movableForms(c.env, address.email);
  const move = body.action === "move";
  // Never move a form they weren't shown: ask again, with the link still good.
  const shown = typeof body.shown === "string" ? body.shown.split(",") : [];
  if (move && moving.some((f) => !shown.includes(f.id))) return verifyPage(token, address.email, account, moving, true);

  if (!(await consumeVerificationToken(db, token))) return staleLink();
  // Moving also brings in forms sent to a +tag of the address, all of them on the page just shown.
  const { formIds, reopened } = move ? await claimFormsForAddresses(c.env, account.id, [address.email], shown) : { formIds: [], reopened: [] };
  if (reopened.length) {
    c.executionCtx.waitUntil(deliverBacklog(c.env, reopened).catch((error) => captureError(c.env, error, { where: "backlog delivery" })));
  }
  const moved = moving.filter((f) => formIds.includes(f.id));
  const outcome = moved.length
    ? `<p><strong>${movingSummary(moved)}</strong> moved to the account <strong>${escapeHtml(account.email)}</strong>${reopened.length ? ", and anything that was waiting is on its way" : ""}.</p>`
    : move
      ? "<p>No forms moved: there was nothing left to move.</p>"
      : moving.length
        ? `<p>${moving.length === 1 ? "Your form or list stays where it is" : "Your forms and lists stay where they are"}: nothing moved.</p>`
        : "";
  return renderPage({
    title: "Email confirmed",
    heading: "Sorted. You're verified.",
    body: `${stamp("Verified")}<p>Notifications from <strong>${escapeHtml(account.email)}</strong> can now be sent to <strong>${escapeHtml(address.email)}</strong>. You can close this tab.</p>${outcome}`,
  });
});

/** For uptime checks (.github/workflows/uptime.yml): up means the Worker runs and the database answers. */
pageRoutes.get("/health", async (c) => {
  try {
    await c.env.DB.prepare("SELECT 1").first();
    return c.json({ ok: true });
  } catch {
    return c.json({ ok: false, error: "database_unavailable" }, 503);
  }
});

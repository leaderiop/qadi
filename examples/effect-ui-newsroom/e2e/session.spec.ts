/**
 * What the server sends with a page, and what the browser keeps of a session.
 *
 * The attributes of a stored cookie are read from the browser's own jar (`context.cookies()`), which is the
 * one place `Secure` and `SameSite` are what the browser enforces and not what a header said.
 */
import { expect, test } from "@playwright/test";

test("a served page is private, varies by cookie, and the session cookies carry their attributes", async ({ page, context }) => {
  const served = await page.request.get("/");
  expect(served.status()).toBe(200);
  expect(served.headers()["cache-control"]).toBe("private, no-store");
  expect(served.headers()["vary"]).toMatch(/\bCookie\b/);

  const signedIn = await page.request.post("/session", { data: { user: "editor" } });
  expect(signedIn.status()).toBe(204);
  const held = await context.cookies();
  const session = held.find((cookie) => cookie.name === "qadi_session");
  const subject = held.find((cookie) => cookie.name === "qadi_subject");
  expect(session).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  expect(subject).toMatchObject({ httpOnly: false, secure: true, sameSite: "Lax" });

  const signedOut = await page.request.post("/session/sign-out");
  expect(signedOut.status()).toBe(204);
  const left = (await context.cookies()).map((cookie) => cookie.name);
  expect(left).not.toContain("qadi_session");
  expect(left).not.toContain("qadi_subject");
});

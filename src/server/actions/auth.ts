import { z } from "zod";
import { dummyHash, hashPassword, isStrongEnough, PASSWORD_RULES, verifyPassword } from "../auth/password";
import { isRole } from "../../shared/rbac";
import { clearSessionCookie, ForbiddenError, getSession, requirePermission, SESSION_HOURS, sessionToken, setSessionCookie } from "../auth/session";
import { mutateAuth, newToken, newUserId, normEmail, readAuth, sha256 } from "../auth/store";
import { mutate } from "../cms/store";
import { clientIp, rateLimit } from "../security/rate-limit";

export type AuthState = { ok: boolean; message: string; at?: number; email?: string; redirect?: string } | null;

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
const GENERIC = "Incorrect email or password.";

async function audit(actor: string, action: string, entity: string, detail: string) {
  await mutate(() => undefined, { actor, action, entity, detail });
}

/** Creates the first Super Admin from ADMIN_EMAIL / ADMIN_PASSWORD when no accounts exist yet. */
async function ensureBootstrapAdmin() {
  const email = process.env["ADMIN_EMAIL"];
  const password = process.env["ADMIN_PASSWORD"];
  if (!email || !password) return;
  const { users } = await readAuth();
  if (users.length > 0) return;
  if (!isStrongEnough(password)) {
    console.error("[auth] ADMIN_PASSWORD must be at least 12 characters; bootstrap admin not created.");
    return;
  }
  const passwordHash = await hashPassword(password);
  await mutateAuth((d) => {
    if (d.users.length > 0) return;
    d.users.push({
      id: newUserId(),
      email: normEmail(email),
      name: "Super Admin",
      role: "super_admin",
      passwordHash,
      disabled: false,
      failedLogins: 0,
      lockedUntil: null,
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
    });
  });
}

/* ───────────── Login / logout ───────────── */

export async function login(_p: AuthState, fd: FormData): Promise<AuthState> {
  const email = normEmail(String(fd.get("email") ?? ""));
  // Echo the email back so the form keeps it after a failed attempt (React resets forms after an action).
  const fail = (message: string): AuthState => ({ ok: false, message, at: Date.now(), email: email.slice(0, 254) });
  if (!(await rateLimit("login", 10, 15 * 60_000))) return fail("Too many sign-in attempts from this network. Please wait 15 minutes.");

  const password = String(fd.get("password") ?? "");
  if (!email || !password) return fail("Please enter your email and password.");

  await ensureBootstrapAdmin();
  const user = (await readAuth()).users.find((u) => u.email === email);

  if (!user) {
    await verifyPassword(password, await dummyHash()); // equalise timing
    await audit(email, "login_failed", "session", `Unknown account (IP ${await clientIp()})`);
    return fail(GENERIC);
  }
  if (user.lockedUntil && Date.parse(user.lockedUntil) > Date.now()) {
    return fail(`This account is temporarily locked after repeated failed attempts. Try again after ${LOCK_MINUTES} minutes.`);
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid || user.disabled) {
    const locked = await mutateAuth((d) => {
      const u = d.users.find((x) => x.id === user.id)!;
      u.failedLogins += 1;
      if (u.failedLogins >= MAX_FAILS) {
        u.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString();
        u.failedLogins = 0;
        return true;
      }
      return false;
    });
    await audit(user.email, "login_failed", "session", `${user.disabled ? "Disabled account" : "Wrong password"}${locked ? " — account locked" : ""} (IP ${await clientIp()})`);
    return fail(locked ? `Too many failed attempts. The account is locked for ${LOCK_MINUTES} minutes.` : GENERIC);
  }

  const token = newToken();
  const expires = new Date(Date.now() + SESSION_HOURS * 3600_000);
  await mutateAuth((d) => {
    const u = d.users.find((x) => x.id === user.id)!;
    u.failedLogins = 0;
    u.lockedUntil = null;
    u.lastLoginAt = new Date().toISOString();
    d.sessions.push({ tokenHash: sha256(token), userId: u.id, expiresAt: expires.toISOString(), createdAt: new Date().toISOString() });
  });
  setSessionCookie(token, expires);
  await audit(user.name, "login", "session", `Signed in (IP ${await clientIp()})`);
  return { ok: true, message: "Signed in.", at: Date.now(), redirect: "/admin" };
}

export async function logout(): Promise<AuthState> {
  const token = sessionToken();
  const session = await getSession();
  if (token) await mutateAuth((d) => void (d.sessions = d.sessions.filter((s) => s.tokenHash !== sha256(token))));
  clearSessionCookie();
  if (session) await audit(session.name, "logout", "session", "Signed out");
  return { ok: true, message: "Signed out.", at: Date.now(), redirect: "/admin/login" };
}

/* ───────────── Own password ───────────── */

export async function changePassword(_p: AuthState, fd: FormData): Promise<AuthState> {
  const fail = (message: string): AuthState => ({ ok: false, message, at: Date.now() });
  const session = await getSession();
  if (!session) return fail("Your session has expired. Please sign in again.");
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (next !== String(fd.get("confirm") ?? "")) return fail("The new passwords don't match.");
  if (!isStrongEnough(next)) return fail(`New password: ${PASSWORD_RULES}`);
  const user = (await readAuth()).users.find((u) => u.id === session.userId);
  if (!user || !(await verifyPassword(current, user.passwordHash))) return fail("Your current password is incorrect.");

  const passwordHash = await hashPassword(next);
  const token = sessionToken() ?? "";
  await mutateAuth((d) => {
    const u = d.users.find((x) => x.id === session.userId)!;
    u.passwordHash = passwordHash;
    // Sign out every other device; keep this session.
    d.sessions = d.sessions.filter((s) => s.userId !== u.id || s.tokenHash === sha256(token));
  });
  await audit(session.name, "update", "password", "Changed own password (other sessions signed out)");
  return { ok: true, message: "Password changed. Any other devices have been signed out.", at: Date.now() };
}

/* ───────────── User management (Super Admin) ───────────── */

const newUserSchema = z.object({
  name: z.string().trim().min(1, "Please enter a name.").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  role: z.string().refine(isRole, "Please choose a role."),
  password: z.string().refine(isStrongEnough, `Temporary password: ${PASSWORD_RULES}`),
});

export async function createUser(_p: AuthState, fd: FormData): Promise<AuthState> {
  try {
    const session = await requirePermission("users.manage");
    const d = newUserSchema.parse(Object.fromEntries(fd));
    const passwordHash = await hashPassword(d.password);
    await mutateAuth((a) => {
      if (a.users.some((u) => u.email === d.email)) throw new ForbiddenError("An account with that email already exists.");
      a.users.push({
        id: newUserId(),
        email: d.email,
        name: d.name,
        role: d.role as never,
        passwordHash,
        disabled: false,
        failedLogins: 0,
        lockedUntil: null,
        lastLoginAt: null,
        createdAt: new Date().toISOString(),
      });
    });
    await audit(session.name, "create", "user", `${d.email} as ${d.role}`);
    return { ok: true, message: `Account created for ${d.email}. Share the temporary password securely and ask them to change it.`, at: Date.now() };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, message: e.message, at: Date.now() };
    if (e instanceof z.ZodError) return { ok: false, message: e.issues[0].message, at: Date.now() };
    throw e;
  }
}

export async function updateUser(_p: AuthState, fd: FormData): Promise<AuthState> {
  try {
    const session = await requirePermission("users.manage");
    const id = String(fd.get("id") ?? "");
    const op = String(fd.get("op") ?? "");
    const role = String(fd.get("role") ?? "");
    if (id === session.userId) throw new ForbiddenError("You can't change your own account here. Use “Change password” instead.");
    let resetHash = "";
    if (op === "reset") {
      const pw = String(fd.get("password") ?? "");
      if (!isStrongEnough(pw)) throw new ForbiddenError(`Temporary password: ${PASSWORD_RULES}`);
      resetHash = await hashPassword(pw);
    }
    const detail = await mutateAuth((a) => {
      const u = a.users.find((x) => x.id === id);
      if (!u) throw new ForbiddenError("User not found.");
      if (op === "toggle") {
        u.disabled = !u.disabled;
        if (u.disabled) a.sessions = a.sessions.filter((s) => s.userId !== u.id); // sign them out everywhere
        return `${u.email} ${u.disabled ? "disabled" : "enabled"}`;
      }
      if (op === "role" && isRole(role)) {
        const before = u.role;
        u.role = role;
        return `${u.email}: ${before} → ${role}`;
      }
      if (op === "reset" && resetHash) {
        u.passwordHash = resetHash;
        u.lockedUntil = null;
        u.failedLogins = 0;
        a.sessions = a.sessions.filter((s) => s.userId !== u.id);
        return `${u.email} password reset (signed out everywhere)`;
      }
      if (op === "unlock") {
        u.lockedUntil = null;
        u.failedLogins = 0;
        return `${u.email} unlocked`;
      }
      throw new ForbiddenError("Unknown action.");
    });
    await audit(session.name, op === "role" ? "permission_change" : "update", "user", detail);
    return { ok: true, message: `Updated: ${detail}`, at: Date.now() };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, message: e.message, at: Date.now() };
    throw e;
  }
}

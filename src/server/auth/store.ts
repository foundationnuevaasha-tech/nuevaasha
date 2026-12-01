import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Role } from "../../shared/rbac";

/**
 * PROTOTYPE auth storage in data/auth.json (kept apart from website content so password
 * hashes never reach page rendering). Mirrors the `users` and `sessions` tables in db/schema.ts.
 */
export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
  disabled: boolean;
  failedLogins: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};

export type SessionRecord = { tokenHash: string; userId: string; expiresAt: string; createdAt: string };

type AuthData = { users: AdminUser[]; sessions: SessionRecord[] };

const FILE = path.join(process.env["DATA_DIR"] ?? path.join(process.cwd(), "data"), "auth.json");

export async function readAuth(): Promise<AuthData> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as AuthData;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return { users: [], sessions: [] };
    throw err;
  }
}

let queue: Promise<unknown> = Promise.resolve();

export function mutateAuth<T>(fn: (d: AuthData) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const d = await readAuth();
    const result = await fn(d);
    const now = Date.now();
    d.sessions = d.sessions.filter((s) => Date.parse(s.expiresAt) > now); // prune expired sessions
    await mkdir(path.dirname(FILE), { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(d, null, 2), "utf8");
    await rename(tmp, FILE);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");
export const newUserId = () => randomUUID();
export const normEmail = (e: string) => e.trim().toLowerCase();

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { seed } from "./seed";
import type { AuditEntry, Cms } from "../../shared/types";

/**
 * PROTOTYPE persistence: a single JSON document in `data/cms.json`.
 * Phase 5 replaces this module with Drizzle/PostgreSQL (see db/schema.ts); callers keep the same API.
 */
const FILE = path.join(process.env["DATA_DIR"] ?? path.join(process.cwd(), "data"), "cms.json");

async function readFresh(): Promise<Cms> {
  try {
    const raw = JSON.parse(await readFile(FILE, "utf8")) as Partial<Cms>;
    // Fill any collections added after the file was created.
    const cms = { ...structuredClone(seed), ...raw } as Cms;
    // Homepage sections added later are inserted after the section they follow in the seed.
    seed.homeSections.forEach((s, i) => {
      if (cms.homeSections.some((x) => x.key === s.key)) return;
      const prev = seed.homeSections[i - 1]?.key;
      cms.homeSections.splice(prev ? cms.homeSections.findIndex((x) => x.key === prev) + 1 : 0, 0, { ...s });
    });
    return cms;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(seed);
    throw err;
  }
}

/** In-memory read-only snapshot used by every request; dropped after each write so readers see the change. */
let snapshot: Promise<Cms> | null = null;
export function getCms(): Promise<Cms> {
  snapshot ??= readFresh().catch((err) => {
    snapshot = null;
    throw err;
  });
  return snapshot;
}

// Serialise writes so two concurrent requests can't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();

type AuditInput = Omit<AuditEntry, "id" | "at">;

export function mutate<T>(fn: (cms: Cms) => T, audit?: AuditInput | ((result: T) => AuditInput)): Promise<T> {
  const run = queue.then(async () => {
    const cms = await readFresh();
    const result = fn(cms);
    if (audit) {
      const entry = typeof audit === "function" ? audit(result) : audit;
      cms.audit.unshift({ id: randomUUID(), at: new Date().toISOString(), ...entry });
      cms.audit = cms.audit.slice(0, 500);
    }
    await mkdir(path.dirname(FILE), { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(cms, null, 2), "utf8");
    await rename(tmp, FILE); // atomic replace
    snapshot = null;
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export const newId = () => randomUUID();
export const now = () => new Date().toISOString();

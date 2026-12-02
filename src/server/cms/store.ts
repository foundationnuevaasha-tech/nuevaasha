import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { seed } from "./seed";
import { loadDoc, updateDoc, useDb } from "../doc-store";
import type { AuditEntry, Cms } from "../../shared/types";

/**
 * Website content as one JSON document: in Postgres when DATABASE_URL is set (production/Vercel),
 * otherwise in `data/cms.json` (local development). Callers use the same API either way.
 */
const FILE = path.join(process.env["DATA_DIR"] ?? path.join(process.cwd(), "data"), "cms.json");
const KEY = "cms";

/** Fill in collections and homepage sections added to the seed after the document was first saved. */
function normalize(raw: Partial<Cms> | null): Cms {
  if (!raw) return structuredClone(seed);
  const cms = { ...structuredClone(seed), ...raw } as Cms;
  // Homepage sections added later are inserted after the section they follow in the seed.
  seed.homeSections.forEach((s, i) => {
    if (cms.homeSections.some((x) => x.key === s.key)) return;
    const prev = seed.homeSections[i - 1]?.key;
    cms.homeSections.splice(prev ? cms.homeSections.findIndex((x) => x.key === prev) + 1 : 0, 0, { ...s });
  });
  return cms;
}

async function readFileRaw(): Promise<Partial<Cms> | null> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Partial<Cms>;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

const readFresh = async (): Promise<Cms> => normalize(useDb() ? ((await loadDoc(KEY)) as Partial<Cms> | null) : await readFileRaw());

/**
 * Read-only snapshot shared by requests; dropped after each write so readers see the change.
 * With the database, other server instances may write too, so the snapshot also expires after a few seconds.
 */
const DB_TTL = 5_000;
let snapshot: Promise<Cms> | null = null;
let snapshotAt = 0;
export function getCms(): Promise<Cms> {
  if (snapshot && useDb() && Date.now() - snapshotAt > DB_TTL) snapshot = null;
  if (!snapshot) {
    snapshotAt = Date.now();
    snapshot = readFresh().catch((err) => {
      snapshot = null;
      throw err;
    });
  }
  return snapshot;
}

// Serialise writes within this process (the database transaction also locks across processes).
let queue: Promise<unknown> = Promise.resolve();

type AuditInput = Omit<AuditEntry, "id" | "at">;

function apply<T>(cms: Cms, fn: (cms: Cms) => T, audit?: AuditInput | ((result: T) => AuditInput)): T {
  const result = fn(cms);
  if (audit) {
    const entry = typeof audit === "function" ? audit(result) : audit;
    cms.audit.unshift({ id: randomUUID(), at: new Date().toISOString(), ...entry });
    cms.audit = cms.audit.slice(0, 500);
  }
  return result;
}

export function mutate<T>(fn: (cms: Cms) => T, audit?: AuditInput | ((result: T) => AuditInput)): Promise<T> {
  const run = queue.then(async () => {
    let result: T;
    if (useDb()) {
      result = await updateDoc(KEY, (raw) => {
        const cms = normalize(raw as Partial<Cms> | null);
        return [cms, apply(cms, fn, audit)];
      });
    } else {
      const cms = normalize(await readFileRaw());
      result = apply(cms, fn, audit);
      await mkdir(path.dirname(FILE), { recursive: true });
      const tmp = `${FILE}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify(cms, null, 2), "utf8");
      await rename(tmp, FILE); // atomic replace
    }
    snapshot = null;
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export const newId = () => randomUUID();
export const now = () => new Date().toISOString();

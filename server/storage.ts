import fs from 'fs';
import path from 'path';
import { SEED_INCIDENTS, SEED_LEGAL_DOCUMENTS } from '../src/data/legalSeed';
import { IncidentReport, LegalDocument, UserRole } from '../src/types';

export interface StoredUser {
  id: string;
  role: UserRole;
  login: string;
  fullName: string;
  titleOrPhone: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface DatabaseState {
  users: StoredUser[];
  incidents: IncidentReport[];
  legalDocs: LegalDocument[];
  nextCaseCounter: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const INCIDENTS_DIR = path.join(DATA_DIR, 'incidents');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(INCIDENTS_DIR)) {
    fs.mkdirSync(INCIDENTS_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function createInitialState(): DatabaseState {
  return {
    users: [],
    incidents: structuredClone(SEED_INCIDENTS),
    legalDocs: structuredClone(SEED_LEGAL_DOCUMENTS),
    nextCaseCounter: 143,
  };
}

let cachedState: DatabaseState | null = null;

function loadExtraIncidentsFromDir(existingIds: Set<string>): IncidentReport[] {
  const extras: IncidentReport[] = [];
  if (!fs.existsSync(INCIDENTS_DIR)) return extras;
  for (const file of fs.readdirSync(INCIDENTS_DIR)) {
    if (!file.endsWith('.json')) continue;
    try {
      const inc = JSON.parse(
        fs.readFileSync(path.join(INCIDENTS_DIR, file), 'utf8')
      ) as IncidentReport;
      if (inc && inc.id && !existingIds.has(inc.id)) {
        extras.push(inc);
        existingIds.add(inc.id);
      }
    } catch {
      // ignore corrupted individual file
    }
  }
  return extras;
}

export function loadDb(): DatabaseState {
  if (cachedState) return cachedState;
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialState();
    const extras = loadExtraIncidentsFromDir(new Set(initial.incidents.map((i) => i.id)));
    if (extras.length > 0) {
      initial.incidents = [...extras, ...initial.incidents].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    cachedState = initial;
    return cachedState;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    const existingLegal = Array.isArray(parsed.legalDocs)
      ? parsed.legalDocs
      : structuredClone(SEED_LEGAL_DOCUMENTS);
    const existingIds = new Set(existingLegal.map((d) => d.id));
    const missingSeedDocs = SEED_LEGAL_DOCUMENTS.filter((d) => !existingIds.has(d.id));
    const mergedLegal =
      missingSeedDocs.length > 0
        ? [...existingLegal, ...structuredClone(missingSeedDocs)]
        : existingLegal;

    const baseIncidents = Array.isArray(parsed.incidents)
      ? parsed.incidents
      : structuredClone(SEED_INCIDENTS);
    const incIds = new Set(baseIncidents.map((i) => i.id));
    const extraIncidents = loadExtraIncidentsFromDir(incIds);
    const mergedIncidents =
      extraIncidents.length > 0
        ? [...extraIncidents, ...baseIncidents].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        : baseIncidents;

    let nextCounter =
      typeof parsed.nextCaseCounter === 'number' ? parsed.nextCaseCounter : 143;
    for (const inc of mergedIncidents) {
      const m = inc.caseNumber?.match(/-(\d+)$/);
      if (m) {
        nextCounter = Math.max(nextCounter, Number(m[1]) + 1);
      }
    }

    cachedState = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      incidents: mergedIncidents,
      legalDocs: mergedLegal,
      nextCaseCounter: nextCounter,
    };

    if (missingSeedDocs.length > 0 || extraIncidents.length > 0) {
      saveDb(cachedState);
    }
    return cachedState;
  } catch {
    const initial = createInitialState();
    cachedState = initial;
    return cachedState;
  }
}

export function saveDb(state: DatabaseState): void {
  ensureDirs();
  cachedState = state;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);

  const seedIds = new Set(SEED_INCIDENTS.map((s) => s.id));
  for (const inc of state.incidents) {
    if (!seedIds.has(inc.id) && /^[a-zA-Z0-9._-]+$/.test(inc.id)) {
      const incPath = path.join(INCIDENTS_DIR, `${inc.id}.json`);
      fs.writeFileSync(incPath, JSON.stringify(inc, null, 2), 'utf8');
    }
  }
}

export function generateCaseNumber(state: DatabaseState): string {
  const num = state.nextCaseCounter;
  state.nextCaseCounter += 1;
  const year = new Date().getFullYear();
  return `UZ-911-${year}-${String(num).padStart(4, '0')}`;
}

export function saveVideoBuffer(buffer: Buffer, extension: string): string {
  ensureDirs();
  const safeExt = extension.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'webm';
  const filename = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${safeExt}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload path');
  }
  fs.writeFileSync(resolved, buffer);
  return filename;
}

export function resolveSafeUploadPath(filename: string): string | null {
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    return null;
  }
  return resolved;
}

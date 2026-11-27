import Dexie, { type Table } from "dexie";

export type Lang = "python" | "javascript";
export type Project = { id: string; name: string; language: Lang; code: string; updatedAt: number;
  userId?: string;      // owner account; undefined = created while signed out
  deletedAt?: number;   // tombstone so deletions sync
  dirty?: 0 | 1;        // 1 = has changes not yet saved to the account
};

class AcademyDB extends Dexie {
  projects!: Table<Project, string>;
  constructor() {
    super("qimuro-academy-pro");
    this.version(1).stores({ projects: "id, updatedAt" });
    this.version(2).stores({ projects: "id, updatedAt, userId, dirty" });
  }
}
export const db = new AcademyDB();

export const starter: Record<Lang, string> = {
  python: 'name = "Qimuro"\nprint(f"Hello from {name}")\n',
  javascript: 'const name = "Qimuro";\nconsole.log(`Hello from ${name}`);\n',
};

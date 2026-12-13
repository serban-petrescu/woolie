import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { type CredentialsStore, type StoredCredentials, storedCredentialsSchema } from '../models/credentials.model.ts';

export class CredentialsStoreService implements CredentialsStore {
  static defaultPath(): string {
    return process.env.WOOLIE_CREDENTIALS ?? join(homedir(), '.woolie', 'credentials.json');
  }

  private readonly filePath: string;

  constructor(filePath: string = CredentialsStoreService.defaultPath()) {
    this.filePath = filePath;
  }

  read(): StoredCredentials | undefined {
    try {
      return storedCredentialsSchema.parse(JSON.parse(readFileSync(this.filePath, 'utf8')));
    } catch {
      return undefined;
    }
  }

  write(credentials: StoredCredentials): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, JSON.stringify(credentials, null, 2), { mode: 0o600 });
    if (process.platform !== 'win32') {
      chmodSync(this.filePath, 0o600);
    }
  }

  clear(): void {
    rmSync(this.filePath, { force: true });
  }
}

import { chmod, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export interface Credentials {
  apiUrl: string;
  cognitoDomain: string;
  clientId: string;
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

function credentialsPath(): string {
  return process.env.WOOLIE_CREDENTIALS ?? join(homedir(), '.woolie', 'credentials.json');
}

export async function loadCredentials(): Promise<Credentials | undefined> {
  try {
    return JSON.parse(await readFile(credentialsPath(), 'utf8')) as Credentials;
  } catch {
    return undefined;
  }
}

export async function saveCredentials(credentials: Credentials): Promise<void> {
  const path = credentialsPath();
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(credentials, null, 2), { mode: 0o600 });
  await chmod(path, 0o600);
}

export async function clearCredentials(): Promise<void> {
  await rm(credentialsPath(), { force: true });
}

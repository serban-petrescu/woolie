import { readFileSync, writeFileSync } from 'node:fs';

// The worker holds no AWS credentials: sessions move only through presigned URLs the API issued for this task.
export async function downloadSession(url: string | null, path: string): Promise<boolean> {
  if (!url) {
    return false;
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`session download returned ${String(response.status)}`);
  }
  writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  return true;
}

export async function uploadSession(url: string, path: string): Promise<void> {
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'content-type': 'application/x-ndjson' },
    body: readFileSync(path),
  });
  if (!response.ok) {
    throw new Error(`session upload returned ${String(response.status)}`);
  }
}

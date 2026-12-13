import { spawn } from 'node:child_process';

export function openBrowser(url: string): void {
  const [command, args] = browserCommand(url);
  spawn(command, args, { stdio: 'ignore', detached: true }).unref();
}

function browserCommand(url: string): [string, string[]] {
  switch (process.platform) {
    case 'win32':
      return ['rundll32', ['url.dll,FileProtocolHandler', url]];
    case 'darwin':
      return ['open', [url]];
    default:
      return ['xdg-open', [url]];
  }
}

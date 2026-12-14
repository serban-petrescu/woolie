import { execFileSync } from 'node:child_process';

export interface GitIdentity {
  token: string;
  repository: string;
  commitName: string;
  commitEmail: string;
}

// The checkout keeps no credentials; pushes go through the App's short-lived token, scoped to this repository.
export function configureGit(workdir: string, identity: GitIdentity): void {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: workdir, stdio: 'ignore' });
  git('config', 'user.name', identity.commitName);
  git('config', 'user.email', identity.commitEmail);
  git('remote', 'set-url', 'origin', `https://github.com/${identity.repository}.git`);
  // `gh` resolves the token from GH_TOKEN; git asks gh for credentials, so the token never lands on disk.
  git('config', 'credential.https://github.com.helper', '');
  git('config', '--add', 'credential.https://github.com.helper', '!gh auth git-credential');
}

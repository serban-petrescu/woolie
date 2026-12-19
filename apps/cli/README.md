# woolie CLI

The human interface to Woolie.

## Install

Requires Node 26. From the repository root:

```sh
pnpm install
pnpm --filter @woolie/cli build
cd apps/cli && npm link
```

`npm link` places a `woolie` shim in the active Node's global bin folder (`npm config get prefix`), which must be on your `PATH`. The shim points at `apps/cli/dist/woolie.mjs`, so rebuilding updates the command in place.

## Use

```sh
woolie login --api <api url>   # first time; the URL is remembered
woolie whoami
woolie space ls
woolie thread new -m "Find 3-room apartments in Cluj under 200k"
woolie thread ls
woolie thread show <thread id>
woolie reply <thread id> -m "Only new buildings"
```

Long messages can be piped through stdin instead of `-m`.

## Teach Woolie

Woolie learns in separate reflection threads, never in the middle of work:

```sh
woolie reflect <thread id...>    # starts one reflection thread over them all; prints its id
woolie thread show <reflection>  # lists the proposed lessons with their exact text
woolie reply <reflection> --approve <lesson id> --reject <lesson id> -m "why"
```

A lesson takes effect only when you approve it, and your reply is recorded as the reason. Lessons you leave out stay open.

Agent-written text is printed with terminal control sequences removed.

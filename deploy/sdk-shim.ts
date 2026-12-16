// Stand-in for "@hatch/space-sdk" on the public server build.
//
// server/src/actions.ts is written against the Muse SDK, but it
// only uses defineAction, z, and ctx.db / ctx.viewer. This shim
// provides exactly that surface so the very same actions module —
// saves, presence, chat, rankings, PvP referee, rating, trade —
// runs unchanged on a free host. deploy/build.ts aliases the SDK
// import to this file when bundling; the Muse build never sees it.
import { z } from "zod";

export { z };

export interface Ctx {
  readonly slug: string;
  readonly invocationId: string;
  readonly spaceDir: string;
  // The drizzle database handle (libSQL/Turso or local SQLite).
  // Typed loosely here; actions.ts calls ctx.db<typeof schema>()
  // and gets the real table types from the schema module.
  readonly db: <TSchema extends Record<string, unknown>>() => any;
  readonly viewer?: {
    source: string;
    ownerUserId?: string;
    userId?: string;
    shareId?: string;
  };
  readonly blobs: unknown;
  emit(data: unknown): void;
  invalidateQueries(): void;
  // public-build markers read by resolveSaveOwner
  readonly publicServer?: boolean;
  readonly claimLegacySaves?: boolean;
  readonly agent: unknown;
  readonly inference: unknown;
  readonly tool: unknown;
}

export interface ActionDefinition<Req = any, Res = any> {
  readonly request: z.ZodType<Req>;
  readonly response: z.ZodType<Res>;
  readonly description?: string;
  readonly handler: (ctx: Ctx, args: Req) => Promise<Res>;
}

export type ActionsModule = Record<string, ActionDefinition>;

export function defineAction<Req, Res>(spec: {
  request: z.ZodType<Req>;
  response: z.ZodType<Res>;
  description?: string;
  handler: (ctx: Ctx, args: Req) => Promise<Res>;
}): ActionDefinition<Req, Res> {
  return spec;
}

// Stand-in for "@hatch/space-sdk/client" on the public server
// build. The client only uses createActionClient (api.ts),
// spaceQueryClient (main.tsx), OneScreen (App.tsx) and
// bytesToBase64 (savecode.ts); this shim
// provides those with the same behaviour, minus the Muse
// shell integration (host header, tab bar, query invalidation
// bridge) that does not exist outside Muse. deploy/build.ts
// aliases the SDK import to this file when bundling the public
// client; the Muse build never sees it.
import { QueryClient } from "@tanstack/react-query";
import { createElement, type CSSProperties, type ReactNode } from "react";

export const spaceQueryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

// Same wire protocol as the Muse client: POST {action, args} to
// ./actions next to the page, read {data} back. Failures carry
// the HTTP status so the game can tell a sleeping free-plan
// server (502/503/504, retry while it wakes) from no server at
// all (the share version).
export class SpaceActionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "SpaceActionError";
    this.status = status;
  }
}

export function createActionClient<TActions>(): {
  [K in keyof TActions]: (
    args: TActions[K] extends { request: { _output: infer Req } }
      ? Req
      : never,
  ) => Promise<
    TActions[K] extends { response: { _output: infer Res } } ? Res : never
  >;
} {
  const endpoint = new URL("./actions", window.location.href).toString();
  return new Proxy(
    {},
    {
      get(_target, name) {
        if (typeof name !== "string") return undefined;
        if (name === "then" || name === "catch" || name === "finally")
          return undefined;
        return async (args: unknown) => {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: name, args: args ?? {} }),
          });
          const body = (await response.json().catch(() => null)) as {
            data?: unknown;
            error?: { message?: string } | string;
          } | null;
          if (!response.ok || !body || body.error) {
            const message =
              body && typeof body.error === "object"
                ? (body.error.message ?? `action ${name} failed`)
                : typeof body?.error === "string"
                  ? body.error
                  : `action ${name} failed (${response.status})`;
            throw new SpaceActionError(message, response.status);
          }
          return body.data;
        };
      },
    },
  ) as never;
}

export type ApiRequest<TActions, K extends keyof TActions> =
  TActions[K] extends { request: { _output: infer Req } } ? Req : never;
export type ApiResponse<TActions, K extends keyof TActions> =
  TActions[K] extends { response: { _output: infer Res } } ? Res : never;

// OneScreen outside the Muse shell: the full dynamic viewport,
// minus the device safe areas the tailwindcss-safe-area plugin
// exposes. Fill is the part that shrinks.
function OneScreenRoot({
  maxWidth = "36rem",
  className,
  style,
  children,
}: {
  maxWidth?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return createElement(
    "div",
    {
      className,
      style: {
        ...style,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        maxWidth,
        marginInline: "auto",
        height:
          "calc(100dvh - var(--twsa-safe-area-inset-top, 0px) - var(--twsa-safe-area-inset-bottom, 0px))",
        minHeight: 0,
      } satisfies CSSProperties,
    },
    children,
  );
}

function OneScreenFill({
  scroll = false,
  className,
  style,
  children,
}: {
  scroll?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return createElement(
    "div",
    {
      className,
      style: {
        ...style,
        flex: "1 1 0%",
        minHeight: 0,
        ...(scroll
          ? { overflowY: "auto", overscrollBehavior: "contain" }
          : {}),
      } satisfies CSSProperties,
    },
    children,
  );
}

export const OneScreen = Object.assign(OneScreenRoot, {
  Fill: OneScreenFill,
});

// Same contract as the SDK's bytesToBase64, used by the
// save-transfer code encoder (client/src/savecode.ts).
// Chunked so a large save never spreads a whole byte array
// into one call.
export function bytesToBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  // a multiple of 3, so no chunk but the last ever pads
  const CHUNK = 0x7ffe;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, i + CHUNK);
    let bin = "";
    for (let j = 0; j < slice.length; j++)
      bin += String.fromCharCode(slice[j] as number);
    parts.push(btoa(bin));
  }
  return parts.join("");
}

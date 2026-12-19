// Builds the public server version into deploy/dist-client
// (the game page) and deploy/dist-server (the Bun server).
//
// The game source is shared with the Muse build untouched; the
// only substitutions are the three SDK imports, aliased to the
// shims in this folder:
//   @hatch/space-sdk         -> sdk-shim.ts        (server)
//   @hatch/space-sdk/client  -> sdk-client-shim.tsx (client)
//   @hatch/space-sdk/fields  -> sdk-fields-shim.ts  (client macro;
//     macro imports bypass bundler plugins, so App.tsx is loaded
//     with that one import line rewritten to a plain import of
//     the shim, whose actionFields() returns the same limits)
import tailwindPlugin from "bun-plugin-tailwind";
import { cp, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";

const rootDir = resolve(import.meta.dir, "..");
// Tailwind's automatic content detection keys off the working
// directory and the entry path; build from the repo root with a
// relative entry, exactly like the Muse build, or utilities go
// missing from the CSS.
process.chdir(rootDir);
const deployDir = import.meta.dir;
const clientOut = join(deployDir, "dist-client");
const serverOut = join(deployDir, "dist-server");

const aliasPlugin = {
  name: "cg-sdk-alias",
  setup(build: Bun.PluginBuilder) {
    build.onResolve({ filter: /^@hatch\/space-sdk$/ }, () => ({
      path: join(deployDir, "sdk-shim.ts"),
    }));
    build.onResolve({ filter: /^@hatch\/space-sdk\/client$/ }, () => ({
      path: join(deployDir, "sdk-client-shim.tsx"),
    }));
    // Painted backgrounds ship to GitHub as .jpg.b64 text (the
    // snapshot push is UTF-8 only); inline them as data URIs.
    // Resolve must succeed even though the .jpg itself is absent
    // from the repository, or the build fails before onLoad.
    build.onResolve({ filter: /\.jpg$/ }, (args) => ({
      path: resolve(dirname(args.importer), args.path),
    }));
    build.onLoad({ filter: /\.jpg$/ }, async (args) => {
      const { existsSync } = await import("node:fs");
      const b64 = existsSync(args.path)
        ? Buffer.from(await readFile(args.path)).toString("base64")
        : (await readFile(`${args.path}.b64`, "utf8")).replace(/\s/g, "");
      return {
        contents: `export default "data:image/jpeg;base64,${b64}";`,
        loader: "js",
      };
    });
    build.onLoad({ filter: /client\/src\/App\.tsx$/ }, async (args) => {
      const source = await readFile(args.path, "utf8");
      const rewritten = source.replace(
        'import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };',
        `import { actionFields } from ${JSON.stringify(join(deployDir, "sdk-fields-shim.ts"))};`,
      );
      if (rewritten === source)
        throw new Error(
          "deploy/build: actionFields macro import not found in App.tsx; " +
            "update the rewrite in deploy/build.ts",
        );
      return { contents: rewritten, loader: "tsx" };
    });
  },
};

await rm(clientOut, { force: true, recursive: true });
await rm(serverOut, { force: true, recursive: true });

const client = await Bun.build({
  entrypoints: ["./client/index.html"],
  outdir: clientOut,
  minify: true,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  naming: {
    asset: "assets/[name]-[hash].[ext]",
    chunk: "assets/[name]-[hash].[ext]",
    entry: "[name].[ext]",
  },
  plugins: [aliasPlugin, tailwindPlugin],
});
if (!client.success) {
  for (const log of client.logs) console.error(log);
  throw new Error("public client build failed");
}

// Bun emits imported-asset URLs without the assets/ prefix the
// files actually land in; re-prefix them (same fix the Muse
// build applies).
const assetFiles = client.outputs
  .filter((o) => o.kind === "asset")
  .map((o) => basename(o.path));
for (const output of client.outputs) {
  if (!/\.(js|css|html)$/.test(output.path)) continue;
  let text = await output.text();
  let changed = false;
  for (const name of assetFiles) {
    const bare = `./${name}`;
    if (text.includes(bare)) {
      text = text.split(bare).join(`./assets/${name}`);
      changed = true;
    }
  }
  if (output.path.endsWith(".css")) {
    // Base page rules the Muse shell normally provides (the SDK
    // stylesheet is not part of the public build): full-height
    // root, no body margin or pull-to-refresh, safe-area
    // variables with fallbacks, and the night-sky backdrop
    // behind the game while it loads.
    text +=
      "\n:root{--twsa-safe-area-inset-top:env(safe-area-inset-top,0px);" +
      "--twsa-safe-area-inset-right:env(safe-area-inset-right,0px);" +
      "--twsa-safe-area-inset-bottom:env(safe-area-inset-bottom,0px);" +
      "--twsa-safe-area-inset-left:env(safe-area-inset-left,0px)}" +
      "html,body{height:100%}body{margin:0;background:#0d1230;" +
      "overscroll-behavior:none;-webkit-tap-highlight-color:transparent}" +
      "[data-generated-space-root]{height:100%}" +
      "html img,html video,html canvas{height:revert-layer}\n";
    changed = true;
  }
  if (output.path.endsWith("index.html")) {
    // public page dressing: real title, a LINE-friendly preview
    // description, the game icon as favicon
    text = text
      .replace(/<title>[^<]*<\/title>/, "<title>コインゴースト アスレワールド</title>")
      .replace(
        '<link rel="icon" href="data:," />',
        '<link rel="icon" href="./icon.webp" />\n' +
          '    <meta name="description" content="塔を登ってコインを稼ぐアスレ×放置ゲーム。オンライン決闘・チャット・ランキング・取引所・レート対応。" />\n' +
          '    <meta property="og:title" content="コインゴースト アスレワールド" />\n' +
          '    <meta property="og:description" content="塔を登ってコインを稼ぐアスレ×放置ゲーム。オンライン決闘・チャット・ランキング・取引所・レート対応。" />\n' +
          '    <meta name="theme-color" content="#0d1230" />',
      );
    changed = true;
  }
  if (changed) await writeFile(output.path, text);
}
// The favicon: prefer a real icon.webp at the repo root, and
// fall back to the base64 copy in deploy/ so a text-only
// snapshot of the repository (no binary files) still builds
// the same icon. Regenerate deploy/icon.webp.b64 whenever
// icon.webp changes: base64 -w 76 icon.webp > deploy/icon.webp.b64
const iconCopied = await cp(
  join(rootDir, "icon.webp"),
  join(clientOut, "icon.webp"),
)
  .then(() => true)
  .catch(() => false);
if (!iconCopied) {
  const encoded = await readFile(join(deployDir, "icon.webp.b64"), "utf8");
  await writeFile(
    join(clientOut, "icon.webp"),
    Buffer.from(encoded.replace(/\s+/g, ""), "base64"),
  );
}

// pre-gzip the text assets; deploy/server.ts serves the .gz
// sibling when the browser accepts it
for (const output of client.outputs) {
  if (!/\.(js|css|html)$/.test(output.path)) continue;
  const bytes = new Uint8Array(await Bun.file(output.path).arrayBuffer());
  await writeFile(`${output.path}.gz`, Bun.gzipSync(bytes));
}

const server = await Bun.build({
  entrypoints: [join(deployDir, "server.ts")],
  outdir: serverOut,
  target: "bun",
  minify: false,
  plugins: [aliasPlugin],
});
if (!server.success) {
  for (const log of server.logs) console.error(log);
  throw new Error("public server build failed");
}

console.log("public build done: deploy/dist-client + deploy/dist-server");

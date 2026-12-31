import base64, hashlib, json, subprocess, sys
from pathlib import Path

ROOT = Path.home() / "workspace/ts-spaces/2dopunwarudoasure"
FILES = [
    "client/src/game.ts",
    "client/src/App.tsx",
    "client/src/play-ui.tsx",
    "client/src/play.ts",
    "client/src/race-ui.tsx",
    "sim/main-remake-from-scratch-2026-12-31-sim.ts",
]
CLIENT = Path.home() / "workspace/custom-connectors/custom.my-dev-tools/bin/client.py"
REPO = "/repos/riomuse40-cmd/coinghost-athleworld"

def git_blob_sha(data: bytes) -> str:
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

def call(endpoint, method, body=None):
    args = {"toolkit_slug": "github", "endpoint": endpoint, "method": method}
    if body is not None:
        args["body"] = body
    p = Path("/tmp/gh-push-args.json")
    p.write_text(json.dumps(args))
    out = subprocess.run(
        [sys.executable, str(CLIENT), "call-tool", "--name",
         "COMPOSIO_PROXY_EXECUTE", "--arguments-file", str(p)],
        capture_output=True, text=True, timeout=300)
    if out.returncode != 0:
        raise SystemExit(f"client failed {method} {endpoint}: {out.stderr[:500]}")
    inner = json.loads(json.loads(out.stdout)["content"][0]["text"])
    if not inner.get("successful"):
        raise SystemExit(f"proxy failed {method} {endpoint}: {str(inner)[:800]}")
    data = inner["data"]
    # small responses: data.data ; large: data.results[0].response.data_preview.data
    if isinstance(data, dict) and "data" in data:
        return data["status"], data["data"]
    res = data["results"][0]["response"]
    return res.get("status"), res["data_preview"]["data"]

status, ref = call(f"{REPO}/git/ref/heads/main", "GET")
head = ref["object"]["sha"]
print("head", head)
status, commit = call(f"{REPO}/git/commits/{head}", "GET")
base_tree = commit["tree"]["sha"]
print("base_tree", base_tree)

tree = []
for rel in FILES:
    data = (ROOT / rel).read_bytes()
    local_sha = git_blob_sha(data)
    status, blob = call(f"{REPO}/git/blobs", "POST", {
        "content": base64.b64encode(data).decode(),
        "encoding": "base64",
    })
    print(rel, "local", local_sha, "remote", blob["sha"], "status", status)
    if blob["sha"] != local_sha:
        raise SystemExit(f"blob sha mismatch {rel}")
    tree.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})

status, new_tree = call(f"{REPO}/git/trees", "POST", {
    "base_tree": base_tree, "tree": tree})
print("tree", new_tree["sha"], status)
status, new_commit = call(f"{REPO}/git/commits", "POST", {
    "message": "一から作り直しの第一スライス（埋没した洞窟地形76件と天井の突出3件を除去、ゲーム内文の指示語6件を具体名へ）",
    "tree": new_tree["sha"],
    "parents": [head],
})
print("commit", new_commit["sha"], status)
status, updated = call(f"{REPO}/git/refs/heads/main", "PATCH", {
    "sha": new_commit["sha"], "force": False})
print("ref updated", updated["object"]["sha"], status)

# verify contents sha per file
for rel in FILES:
    local_sha = git_blob_sha((ROOT / rel).read_bytes())
    status, content = call(f"{REPO}/contents/{rel}?ref=main", "GET")
    print("verify", rel, content["sha"], "match", content["sha"] == local_sha)
    if content["sha"] != local_sha:
        raise SystemExit(f"verify mismatch {rel}")
print("PUSH_OK", new_commit["sha"])

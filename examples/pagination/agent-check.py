"""Exercise a local agent handoff over stdio using only checked-in synthetic facts."""
import json
from pathlib import Path
import subprocess

request = json.loads(Path(__file__).with_name("request.json").read_text())


def evidence(reply):
    text = reply["content"][0]["text"]
    _, opening, *payload, closing = text.splitlines()
    if not opening.startswith("<<<UNTRUSTED_RECIPE_DATA:") or closing != opening.replace("<<<", "<<<END_"):
        raise ValueError("Invalid evidence frame")
    return json.loads("\n".join(payload))


def check(server):
    def send(method, params, sequence=None):
        msg = dict(jsonrpc="2.0", method=method, params=params)
        if sequence is not None:
            msg["id"] = sequence
        server.stdin.write(json.dumps(msg) + "\n")
        server.stdin.flush()
        if sequence is not None:
            reply = json.loads(server.stdout.readline())
            if reply["id"] != sequence:
                raise ValueError("Unexpected response")
            return reply["result"]

    send("initialize", dict(protocolVersion="2025-06-18", capabilities={},
                            clientInfo=dict(name="local-check", version="1")), 1)
    send("notifications/initialized", {})
    available = send("tools/list", {}, 2)["tools"]
    if len(available) != 4 or not all(t["annotations"]["readOnlyHint"] for t in available):
        raise ValueError("Unexpected tools")
    match = evidence(send("tools/call", dict(name="recipe.match", arguments=request), 3))
    local = dict(lesson=match["local"])
    witness = evidence(send("tools/call", dict(name="counterexample.trace", arguments=local), 4))
    diff = evidence(send("tools/call", dict(name="adaptation.diff", arguments=dict(
        **local, proposal=match["proposal"])), 5))
    replay = evidence(send("tools/call", dict(name="example.replay", arguments=dict(
        lesson=dict(diff["next"], fixture="tie"))), 6))
    if (match["decision"] != "adapt" or witness["proof"]["actual"] != "BC"
            or not diff["acceptable"] or replay["actual"] != "BAC"):
        raise ValueError("Incorrect transfer")
    print("Rejected BC. Adapted cursor recovered BAC. No files changed.")


with subprocess.Popen(["node", "packages/mcp-server/dist/lesson-tools.js"],
                      stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as process:
    check(process)

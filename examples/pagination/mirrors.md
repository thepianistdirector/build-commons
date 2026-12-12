# What a counterexample changes

A working cursor for ascending IDs can skip A on a descending tie. Reproduce the disagreement, then show a corrected candidate to the next reader. This local reference implementation uses two independent in-memory replicas. It has no production distribution service.

```bash
npx vitest run packages/registry/test/lesson-mirror.test.ts
```

| Receipt | Reader-visible change |
| --- | --- |
| 1 · release | Version 1 is eligible for ascending requests after all built-in cases pass. |
| 2 · challenge | The replica reproduces the missing row for the other order and hides version 1 on both reads. |
| 3 · correction | A change for that target and fixture must pass all examples before version 2 becomes available. |
| 4 · withdrawal | A deletion-key holder can end distribution at any stage. Both read paths empty immediately on receipt. |

The local publisher pins a new Ed25519 public key for each lesson. No contributor identity travels in a notice. The signed bytes use the exact compact JSON property order emitted by the issuer, prefixed by the protocol version and a newline. A mirror checks the signature and independently replays the evidence. Identical snapshots, changes for other lessons, invalid transitions and corrections delivered too early are refused. A signed withdrawal can skip missing receipts. The publisher checks the private capability against a SHA-256 digest in constant time. Only the signed withdrawal goes to the replicas.

A disconnected copy has unknown status. Verify each replica after reconnecting. Signed events establish origin under a pinned key, not global freshness or correctness. This demonstration has no durable high-water mark, key recovery or trusted bootstrap across restarts. Treat a restarted replica as untrusted until independently synchronized. Backups, downloads and text already displayed cannot be erased by this protocol.

## Try two isolated replicas

From the repository root with Node.js 22+ and npm, use a terminal and fixed synthetic data only.

```bash
npm ci
npm run build
node packages/registry/dist/drill.js
```

1. The strict schema rejects an extra author field. The second preview is rebuilt from fixed fields. General free-text anonymization is outside this exercise.
2. Press Enter to decline before any listener starts. Type the displayed code to allow this session to share, challenge and withdraw the synthetic example.
3. Two Node processes start separate stores on ephemeral loopback ports. The second developer retrieves version 1 from each and requests a transfer to mixed order. Both reject BC instead of BAC. A receives the signed challenge first. Delivery to B is held back to simulate disconnection, then resumed. Both hide the old version.
4. Inspect the correction. Type `mixed` to apply it to both replicas, or Enter to decline. In this rehearsal the second role holds the synthetic withdrawal key. Either path ends with withdrawal and checks for 404 responses and empty searches.

## Local HTTP contract

The drill calls each process with a pinned public key. Only a signed event can update a replica. The private key and deletion capability stay with the issuer. No credentials are forwarded. These loopback routes have no public server support. The standalone lesson MCP server has no update access.

| Method and path | Result |
| --- | --- |
| POST /analyze | JSON object with name and input. Uses the same four operations as the CLI and MCP. |
| POST /notices | Signed lesson receipt. Refused events change no state. |
| GET /lessons/1 or /lessons/2 | Active synthetic data only. Missing, hidden and withdrawn versions return 404. |
| GET /search/ascending or /search/mixed | Exact order match or an empty list. |
| GET /status | Sequence and phase, plus recomputed evidence during quarantine. |

Use a trusted machine. The API has no reader authentication or persistence. Never send personal data, code, arbitrary recipes, queries or secrets. Nothing here contacts an external host. Delayed delivery is simulated. This is not a test of production partitions or independent operators.

## Learn about a withdrawal offline

Start the drill with a fresh path under a private directory. After the share prompt, type `keep` only if you want to retain the original synthetic reference. Otherwise press Enter and no archive is created. The optional copy survives withdrawal.

```bash
out=$(mktemp -d)
node packages/registry/dist/drill.js --offline "$out/copy"
node packages/registry/dist/offline.js "$out/copy/reference.json"
node packages/registry/dist/offline.js "$out/copy/reference.json" "$out/copy/bulletin.json"
```

Without a bulletin the result is **unknown**. With the matching signed challenge and withdrawal it is **withdrawn**, including the locally recomputed BC versus BAC counterexample. A challenge by itself yields **disputed**. A withdrawal takes precedence even if challenge evidence is missing or corrupt.

Keep reference.json in trusted local storage. It pins the original public key and release. Never take a replacement reference from the same untrusted source as a bulletin. The second file carries the signed events, no deletion key, adopter ID or submitted recipe. A reader can check it after both replicas stop without a network call. This example writes both files locally, with no subscription or delivery service.

The checker is stateless. Withholding a newer bulletin can hide an update. An unknown result never authorizes reuse. A crash, incomplete write or missing file requires independent verification. Retain a verified withdrawal with any copy you keep.

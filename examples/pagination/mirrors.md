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

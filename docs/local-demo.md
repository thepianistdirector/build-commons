# Two feeds, one missing row

Try a fixed synthetic example in an interactive terminal with Node.js 22+. Run from the repository root on the demo branch.

```bash
npm ci
npm run build
node packages/registry/dist/reuse-demo.js
```

1. **Solve the first feed.** Enter the three IDs in ascending time order, breaking ties by ID. Watch a time-only cursor drop a row.
2. **Review the failure.** The strict schema rejects an extra synthetic author field before any write. The example rebuilds a draft from the allowed fields and shows the entire result. No personal value is printed. These checks cannot detect sensitive text hidden inside an allowed field.
3. **Choose.** Press Enter to cancel. To continue, type the eight characters shown for this preview. A wrong code or piped input cannot share. Only a fixed synthetic example can enter this in-memory store.
4. **Switch roles.** The second developer searches the same process with a different request. Inspect the rule inside the random boundary, then enter the IDs for the new feed. A trusted local check compares the cursor with the expected order. Recipe text remains data.
5. **Check withdrawal.** The demo deletes the record with its private key and checks both direct lookup and search. Text already displayed stays in the terminal.

This measures two short ordering exercises, including retrieval and reading on the second attempt. A miss invalidates the pair. A negative difference means reuse took longer. Practice effects and different inputs make this unsuitable for a performance claim. No timings leave the process.

No public service, real input files, free-text submissions, background capture or agent access are involved. The production CLI and full detector pipeline are separate work.

Run `npx vitest run packages/registry/test/reuse-demo.test.ts` for the simulated sessions, including withdrawal on interruption.

/** Pornirea bazei locale: o eroare trecătoare se reia, pe același port și cu datele păstrate. */
import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";

const PORT = "27119";

test("MongoDB se reia după ConfigurationInProgress, pe același port", async () => {
  test.setTimeout(120_000);
  const dosar = await mkdtemp(join(tmpdir(), "reluare-mongo-"));
  const ruleaza = async (pas: string) =>
    (await promisify(execFile)(process.execPath, ["teste/reluare-mongo.mts", pas, PORT, dosar], { timeout: 60_000 })).stdout;

  expect(await ruleaza("creeaza")).toContain('REZULTAT {"injectate":0,"documente":1}');
  expect(await ruleaza("reia")).toContain('REZULTAT {"injectate":2,"documente":1}');
  await rm(dosar, { recursive: true, force: true, maxRetries: 5 });
});

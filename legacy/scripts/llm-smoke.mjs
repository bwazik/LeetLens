#!/usr/bin/env node
/**
 * One live call per provider tier. Keys come from the environment only:
 *   OPENCODE_API_KEY=... GEMINI_API_KEY=... GROQ_API_KEY=... npm run llm:smoke
 */
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "silent",
});
try {
  const { chainFromEnv } = await server.ssrLoadModule("/scripts/llm/chain.ts");
  const tiers = chainFromEnv(process.env);
  if (tiers.length === 0) {
    console.error("no key set: OPENCODE_API_KEY, GEMINI_API_KEY or GROQ_API_KEY");
    process.exit(2);
  }
  let failed = 0;
  for (const tier of tiers) {
    try {
      const result = await tier.client.generate({
        prompt: "Reply with exactly the word ok",
        maxTokens: 512,
      });
      console.log("pass  " + tier.name + "  " + JSON.stringify(result.text.slice(0, 40)));
    } catch (error) {
      failed += 1;
      console.log("FAIL  " + tier.name + "  " + String(error.message));
    }
  }
  process.exit(failed === 0 ? 0 : 1);
} finally {
  await server.close();
}

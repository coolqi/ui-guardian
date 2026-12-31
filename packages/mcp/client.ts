import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

export async function withClient<T>(run: (client: Client) => Promise<T>) {
  const client = new Client({
    name: "guardian-example-client",
    version: "0.1.0",
  });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [
      "--experimental-strip-types",
      fileURLToPath(new URL("./server.ts", import.meta.url)),
    ],
    cwd: tmpdir(),
    stderr: "inherit",
  });
  try {
    await client.connect(transport);
    return await run(client);
  } finally {
    await client.close();
  }
}

import { spawn } from "node:child_process";

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1"], {
  stdio: "inherit",
  env: { ...process.env, HOSTNAME: "127.0.0.1" },
});

console.log("Tier-five accessibility fixture: http://127.0.0.1:3000/?fixture=tier5");
server.on("error", (error) => {
  console.error("Could not start the loopback development server:", error);
  process.exitCode = 1;
});
server.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
process.once("SIGINT", () => server.kill("SIGINT"));

import "./test-env.mjs";
import { spawn } from "node:child_process";
import { once } from "node:events";
const port = 3978,
  base = "http://127.0.0.1:" + port;
const env = {
  ...process.env,
  PORT: port,
  DB: ":memory:",
  SMTP_URL: "",
  PUBLIC_URL: base,
  LOUDER_TEST_URL: base,
};
async function run(task) {
  const p = spawn("npm", ["run", task], { env, stdio: "inherit" });
  const [status] = await once(p, "exit");
  if (status !== 0) throw Error("Falha em " + task);
}
await run("build");
await run("test");
await run("fluxos");
await run("auth");
const app = spawn(process.execPath, ["server.mjs"], {
  env,
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await Promise.race([
    once(app.stdout, "data"),
    once(app, "exit").then(() => {
      throw Error("Falha ao iniciar servidor de testes");
    }),
  ]);
  env.MOBILE = "0";
  await run("e2e");
  env.MOBILE = "1";
  await run("e2e");
  delete env.MOBILE;
  for (const suite of ["market-test.mjs", "journeys.mjs"]) {
    const processTest = spawn(process.execPath, [suite], {
      env,
      stdio: "inherit",
    });
    const [code] = await once(processTest, "exit");
    if (code !== 0) throw Error("Falha em " + suite);
  }
  await run("visual");
} finally {
  app.kill();
}

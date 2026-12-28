import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createServer, connect } from "node:net";
import { createHash } from "node:crypto";
const root = fileURLToPath(new URL("../", import.meta.url));
const id = createHash("sha256").update(root).digest("hex").slice(0, 12);
const pipe = process.platform === "win32" ? "\\\\.\\pipe\\fittrack-" + id : "/tmp/fittrack-" + id + ".sock";
if (process.argv.includes("--stop")) {
  const client = connect(pipe, () => client.end("stop"));
  client.once("error", () => console.log("No FitTrack development session found."));
} else {
  const children = [];
  let stopping = false;
  const channel = createServer((socket) =>
    socket.on("data", (message) => {
      if (message.toString() === "stop") {
        socket.end();
        stop();
      }
    })
  );
  function stop() {
    if (stopping) return;
    stopping = true;
    for (const child of children) if (child.exitCode === null) child.kill("SIGTERM");
    channel.close();
  }
  channel.on("error", () => {
    console.error("Development session already running or unavailable.");
    process.exitCode = 1;
  });
  channel.listen(pipe, () => {
    for (const [dir, args] of [
      ["server", ["--import", "tsx", "--watch", "src/index.ts"]],
      ["client", ["node_modules/vite/bin/vite.js", "--strictPort"]],
    ]) {
      const child = spawn(process.execPath, args, { cwd: root + dir, stdio: "inherit" });
      children.push(child);
      child.once("exit", (code) => {
        if (!stopping) {
          process.exitCode = code || 1;
          stop();
        }
      });
    }
  });
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

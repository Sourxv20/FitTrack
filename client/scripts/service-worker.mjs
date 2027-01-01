import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist/assets")
  .filter((f) => /\.(mjs|js|css|woff2)$/.test(f))
  .map((f) => "/assets/" + f);
const revision = createHash("sha256")
  .update(readFileSync("scripts/sw-template.js"))
  .update(files.join())
  .update(readFileSync("dist/index.html"))
  .digest("hex")
  .slice(0, 14);
writeFileSync(
  "dist/sw.js",
  readFileSync("scripts/sw-template.js", "utf8")
    .replace("__BUILD__", revision)
    .replace("__ASSETS__", JSON.stringify([...files, "/sprint.jpg", "/strength.jpg", "/fittrack.svg", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"]))
);

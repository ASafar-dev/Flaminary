import { readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";

const files = [];
function addFiles(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const file = join(folder, entry.name);
    if (entry.isDirectory()) addFiles(file);
    else if (file.endsWith(".js")) files.push(file);
  }
}
for (const folder of ["src", "scripts", "tests"]) {
  try { addFiles(resolve(folder)); } catch (error) { if (error.code !== "ENOENT") throw error; }
}
for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { stdio: "inherit", windowsHide: true });
  if (result.status !== 0) process.exit(result.status || 1);
}
console.log(`Checked ${files.length} backend JavaScript files.`);

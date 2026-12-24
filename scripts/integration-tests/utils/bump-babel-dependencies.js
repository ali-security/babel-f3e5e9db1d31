import fs from "fs";
import path from "path";

const packageJSONPath = path.resolve(process.cwd(), "./package.json");
const content = (await import(packageJSONPath, { with: { type: "json" } }))
  .default;

function bumpBabelDependency(type, version) {
  const dependencies = content[type];
  for (const dep of Object.keys(dependencies)) {
    if (dep.startsWith("@babel/") && !dependencies[dep].includes(":")) {
      dependencies[dep] = version;
      console.log(`Bumped ${type}:${dep} to ${version}`);
    }
  }
}

if (process.argv[2] === "resolutions") {
  const resolutions = content.resolutions || {};
  for (const name of fs.readdirSync(
    new URL("../../../packages", import.meta.url)
  )) {
    if (!name.startsWith("babel-")) continue;
    resolutions[name.replace("babel-", "@babel/")] = "*";
  }
  content.resolutions = resolutions;
} else {
  // Overridable so CI can pin a major line: "latest" resolves to whatever the
  // registry tags today (Babel 8, ESM-only), which the node <= 10 legs cannot load.
  const targetVersion = process.env.BABEL_DEP_VERSION || "latest";
  if ("peerDependencies" in content) {
    bumpBabelDependency("peerDependencies", "*");
  }
  if ("devDependencies" in content) {
    bumpBabelDependency("devDependencies", targetVersion);
  }
  if ("dependencies" in content) {
    bumpBabelDependency("dependencies", targetVersion);
  }
}

fs.writeFileSync(packageJSONPath, JSON.stringify(content, undefined, 2));

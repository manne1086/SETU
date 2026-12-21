import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import hre from "hardhat";

async function main() {
  await hre.run("compile");
  const dir = path.join(__dirname, "..", "..", "frontend", "lib", "abi");
  mkdirSync(dir, { recursive: true });
  for (const name of ["SetuRoles", "CaseRegistry", "FreezeRequestManager"]) {
    const { abi } = await hre.artifacts.readArtifact(name);
    writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(abi, null, 2) + "\n");
    console.log(`Wrote frontend/lib/abi/${name}.json`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

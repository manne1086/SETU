import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import hre from "hardhat";

async function main() {
  const { ethers, network } = hre;
  const [deployer] = await ethers.getSigners();
  if (!deployer) throw new Error("No deployer account. Set DEPLOYER_PRIVATE_KEY in contracts/.env.");

  const contracts: Record<string, { address: string; block: number; args: string[] }> = {};
  async function deploy(name: string, args: string[]) {
    const contract = await (await ethers.getContractFactory(name)).deploy(...args);
    const receipt = await contract.deploymentTransaction()!.wait();
    const address = await contract.getAddress();
    contracts[name] = { address, block: receipt!.blockNumber, args };
    console.log(`${name}: ${address}`);
    return address;
  }

  const roles = await deploy("SetuRoles", [deployer.address]);
  const cases = await deploy("CaseRegistry", [roles]);
  await deploy("FreezeRequestManager", [roles, cases]);

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const dir = path.join(__dirname, "..", "deployments");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${network.name}.json`);
  writeFileSync(file, JSON.stringify({ chainId, admin: deployer.address, contracts }, null, 2) + "\n");
  console.log(`Wrote ${file}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

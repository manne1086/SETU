import { ethers } from "hardhat";

export const id = (s: string) => ethers.id(s);
export const ROLE = {
  investigator: id("INVESTIGATOR_ROLE"),
  supervisor: id("SUPERVISOR_ROLE"),
  vasp: id("VASP_OFFICER_ROLE"),
  verifier: id("VERIFIER_ROLE"),
};
export const STATION = id("station-1");
export const VASP = id("vasp-1");

export async function deployAll() {
  const [admin, investigator, investigator2, supervisor, officer, otherOfficer, outsider] =
    await ethers.getSigners();
  const roles = await ethers.deployContract("SetuRoles", [admin.address]);
  const cases = await ethers.deployContract("CaseRegistry", [await roles.getAddress()]);
  const freeze = await ethers.deployContract("FreezeRequestManager", [
    await roles.getAddress(),
    await cases.getAddress(),
  ]);
  await roles.grantOfficer(investigator, ROLE.investigator, STATION);
  await roles.grantOfficer(investigator2, ROLE.investigator, STATION);
  await roles.grantOfficer(supervisor, ROLE.supervisor, STATION);
  await roles.grantOfficer(officer, ROLE.vasp, VASP);
  await roles.grantOfficer(otherOfficer, ROLE.vasp, id("vasp-2"));
  return { roles, cases, freeze, admin, investigator, investigator2, supervisor, officer, otherOfficer, outsider };
}

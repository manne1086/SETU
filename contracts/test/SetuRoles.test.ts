import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployAll, id, ROLE, STATION, VASP } from "./fixtures";

describe("SetuRoles", () => {
  it("rejects a zero admin", async () => {
    const factory = await ethers.getContractFactory("SetuRoles");
    await expect(factory.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(factory, "InvalidOfficer");
  });

  describe("grantOfficer", () => {
    it("grants the role, sets the scope and emits", async () => {
      const { roles, outsider } = await loadFixture(deployAll);
      await expect(roles.grantOfficer(outsider, ROLE.verifier, STATION))
        .to.emit(roles, "OfficerGranted")
        .withArgs(outsider.address, ROLE.verifier, STATION);
      expect(await roles.hasRole(ROLE.verifier, outsider)).to.equal(true);
      expect(await roles.scopeOf(outsider)).to.equal(STATION);
    });

    it("is admin only", async () => {
      const { roles, investigator, outsider } = await loadFixture(deployAll);
      await expect(
        roles.connect(investigator).grantOfficer(outsider, ROLE.investigator, STATION),
      ).to.be.revertedWithCustomError(roles, "AccessControlUnauthorizedAccount");
    });

    it("rejects unknown roles, the zero address and an empty scope", async () => {
      const { roles, outsider } = await loadFixture(deployAll);
      await expect(roles.grantOfficer(outsider, id("OTHER"), STATION)).to.be.revertedWithCustomError(
        roles,
        "UnknownRole",
      );
      await expect(
        roles.grantOfficer(ethers.ZeroAddress, ROLE.investigator, STATION),
      ).to.be.revertedWithCustomError(roles, "InvalidOfficer");
      await expect(
        roles.grantOfficer(outsider, ROLE.investigator, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(roles, "InvalidOfficer");
    });

    it("keeps one scope per address", async () => {
      const { roles, investigator } = await loadFixture(deployAll);
      await expect(roles.grantOfficer(investigator, ROLE.vasp, VASP)).to.be.revertedWithCustomError(
        roles,
        "ScopeConflict",
      );
      await roles.grantOfficer(investigator, ROLE.verifier, STATION);
      await roles.revokeOfficer(investigator, ROLE.verifier);
      expect(await roles.scopeOf(investigator)).to.equal(STATION);
      // With a single role left, re-granting it moves the officer.
      await roles.grantOfficer(investigator, ROLE.investigator, id("station-2"));
      expect(await roles.scopeOf(investigator)).to.equal(id("station-2"));
    });

    it("cannot be bypassed with grantRole", async () => {
      const { roles, outsider } = await loadFixture(deployAll);
      await expect(roles.grantRole(ROLE.investigator, outsider)).to.be.revertedWithCustomError(
        roles,
        "UseGrantOfficer",
      );
      await roles.grantRole(ethers.ZeroHash, outsider);
      expect(await roles.hasRole(ethers.ZeroHash, outsider)).to.equal(true);
    });
  });

  describe("revokeOfficer", () => {
    it("revokes, clears the scope and emits", async () => {
      const { roles, officer } = await loadFixture(deployAll);
      await expect(roles.revokeOfficer(officer, ROLE.vasp))
        .to.emit(roles, "OfficerRevoked")
        .withArgs(officer.address, ROLE.vasp);
      expect(await roles.hasRole(ROLE.vasp, officer)).to.equal(false);
      expect(await roles.scopeOf(officer)).to.equal(ethers.ZeroHash);
    });

    it("is admin only and rejects unknown roles", async () => {
      const { roles, officer } = await loadFixture(deployAll);
      await expect(roles.connect(officer).revokeOfficer(officer, ROLE.vasp)).to.be.revertedWithCustomError(
        roles,
        "AccessControlUnauthorizedAccount",
      );
      await expect(roles.revokeOfficer(officer, ethers.ZeroHash)).to.be.revertedWithCustomError(
        roles,
        "UnknownRole",
      );
    });

    it("does nothing for a role the address does not hold", async () => {
      const { roles, outsider } = await loadFixture(deployAll);
      await expect(roles.revokeOfficer(outsider, ROLE.vasp)).not.to.emit(roles, "OfficerRevoked");
    });

    it("cleans up after renounceRole too", async () => {
      const { roles, officer } = await loadFixture(deployAll);
      await expect(roles.connect(officer).renounceRole(ROLE.vasp, officer)).to.emit(roles, "OfficerRevoked");
      expect(await roles.scopeOf(officer)).to.equal(ethers.ZeroHash);
    });
  });
});

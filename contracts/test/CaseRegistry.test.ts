import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture, time } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployAll, id, ROLE } from "./fixtures";

const REF = id("case-ref");
const META = id("meta");
const HASH = id("report");
const [OPEN, FROZEN, CLOSED] = [0, 1, 2];

async function withCase() {
  const f = await deployAll();
  await f.cases.connect(f.investigator).openCase(REF, META);
  return f;
}

describe("CaseRegistry", () => {
  describe("openCase", () => {
    it("opens a case with the caller as custodian", async () => {
      const { cases, investigator } = await loadFixture(deployAll);
      expect(await cases.connect(investigator).openCase.staticCall(REF, META)).to.equal(1n);
      await expect(cases.connect(investigator).openCase(REF, META))
        .to.emit(cases, "CaseOpened")
        .withArgs(1n, REF, investigator.address);
      const c = await cases.getCase(1);
      expect([c.caseRef, c.metaHash, c.custodian, c.status]).to.deep.equal([REF, META, investigator.address, 0n]);
    });

    it("needs the investigator role", async () => {
      const { cases, supervisor, outsider } = await loadFixture(deployAll);
      for (const who of [supervisor, outsider]) {
        await expect(cases.connect(who).openCase(REF, META)).to.be.revertedWithCustomError(cases, "NotAuthorised");
      }
    });

    it("rejects an empty case reference", async () => {
      const { cases, investigator } = await loadFixture(deployAll);
      await expect(
        cases.connect(investigator).openCase(ethers.ZeroHash, META),
      ).to.be.revertedWithCustomError(cases, "EmptyHash");
    });
  });

  describe("anchorEvidence and verify", () => {
    it("anchors and verifies", async () => {
      const { cases, investigator } = await loadFixture(withCase);
      await expect(cases.connect(investigator).anchorEvidence(1, HASH, "cid", 1))
        .to.emit(cases, "EvidenceAnchored")
        .withArgs(1n, HASH, "cid", 1, investigator.address);
      const at = BigInt(await time.latest());
      expect([...(await cases.verify(HASH))]).to.deep.equal([true, 1n, investigator.address, at, 1n]);
    });

    it("reports an unknown hash as not found", async () => {
      const { cases } = await loadFixture(withCase);
      expect([...(await cases.verify(id("tampered")))]).to.deep.equal([false, 0n, ethers.ZeroAddress, 0n, 0n]);
    });

    it("is limited to the custodian, who must still hold a role", async () => {
      const { cases, roles, investigator, investigator2 } = await loadFixture(withCase);
      await expect(
        cases.connect(investigator2).anchorEvidence(1, HASH, "cid", 0),
      ).to.be.revertedWithCustomError(cases, "NotAuthorised");
      await roles.revokeOfficer(investigator, ROLE.investigator);
      await expect(
        cases.connect(investigator).anchorEvidence(1, HASH, "cid", 0),
      ).to.be.revertedWithCustomError(cases, "NotAuthorised");
    });

    it("rejects bad input, unknown cases and a second anchor of the same hash", async () => {
      const { cases, investigator } = await loadFixture(withCase);
      const c = cases.connect(investigator);
      await expect(c.anchorEvidence(9, HASH, "cid", 0)).to.be.revertedWithCustomError(cases, "UnknownCase");
      await expect(c.anchorEvidence(1, ethers.ZeroHash, "cid", 0)).to.be.revertedWithCustomError(cases, "EmptyHash");
      await expect(c.anchorEvidence(1, HASH, "cid", 3)).to.be.revertedWithCustomError(cases, "InvalidKind");
      await c.anchorEvidence(1, HASH, "cid", 0);
      await c.openCase(id("other"), META);
      await expect(c.anchorEvidence(2, HASH, "cid", 0)).to.be.revertedWithCustomError(cases, "AlreadyAnchored");
    });

    it("rejects a closed case", async () => {
      const { cases, investigator } = await loadFixture(withCase);
      await cases.connect(investigator).setStatus(1, CLOSED);
      await expect(
        cases.connect(investigator).anchorEvidence(1, HASH, "cid", 0),
      ).to.be.revertedWithCustomError(cases, "CaseClosed");
    });
  });

  describe("transferCustody", () => {
    it("moves custody and the right to anchor", async () => {
      const { cases, investigator, supervisor } = await loadFixture(withCase);
      await expect(cases.connect(investigator).transferCustody(1, supervisor))
        .to.emit(cases, "CustodyTransferred")
        .withArgs(1n, investigator.address, supervisor.address);
      await expect(
        cases.connect(investigator).anchorEvidence(1, HASH, "cid", 0),
      ).to.be.revertedWithCustomError(cases, "NotAuthorised");
      await cases.connect(supervisor).anchorEvidence(1, HASH, "cid", 0);
    });

    it("is limited to the current custodian", async () => {
      const { cases, investigator2 } = await loadFixture(withCase);
      await expect(
        cases.connect(investigator2).transferCustody(1, investigator2),
      ).to.be.revertedWithCustomError(cases, "NotAuthorised");
    });

    it("rejects an ineligible recipient or a closed case", async () => {
      const { cases, investigator, investigator2, officer } = await loadFixture(withCase);
      const c = cases.connect(investigator);
      await expect(c.transferCustody(1, officer)).to.be.revertedWithCustomError(cases, "InvalidCustodian");
      await expect(c.transferCustody(1, investigator)).to.be.revertedWithCustomError(cases, "InvalidCustodian");
      await c.setStatus(1, CLOSED);
      await expect(c.transferCustody(1, investigator2)).to.be.revertedWithCustomError(cases, "CaseClosed");
    });
  });

  describe("setStatus", () => {
    it("freezes, closes and reopens", async () => {
      const { cases, investigator } = await loadFixture(withCase);
      for (const status of [FROZEN, CLOSED, OPEN]) {
        await expect(cases.connect(investigator).setStatus(1, status))
          .to.emit(cases, "StatusChanged")
          .withArgs(1n, status);
      }
    });

    it("is limited to the custodian and to real changes", async () => {
      const { cases, investigator, outsider } = await loadFixture(withCase);
      await expect(cases.connect(outsider).setStatus(1, FROZEN)).to.be.revertedWithCustomError(cases, "NotAuthorised");
      await expect(cases.connect(investigator).setStatus(1, OPEN)).to.be.revertedWithCustomError(cases, "InvalidStatus");
      await expect(cases.connect(investigator).setStatus(1, 3)).to.be.revertedWithCustomError(cases, "InvalidStatus");
    });
  });
});

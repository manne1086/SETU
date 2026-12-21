import { expect } from "chai";
import { ethers, network } from "hardhat";
import { loadFixture, time } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { deployAll, id, ROLE, VASP } from "./fixtures";

const NOTICE = id("notice");
const WALLETS = id("wallets");
const RESPONSE = id("response");
const [DRAFTED, APPROVED, ACKNOWLEDGED, RESPONDED, ESCALATED] = [1n, 2n, 3n, 4n, 5n];

type Fixture = Awaited<ReturnType<typeof deployAll>>;

async function sign(
  f: Fixture,
  signer: HardhatEthersSigner,
  requestId: number,
  deadline: number,
  overrides: { verifyingContract?: string; chainId?: number; noticeHash?: string } = {},
) {
  const domain = {
    name: "SetuFreeze",
    version: "1",
    chainId: overrides.chainId ?? network.config.chainId!,
    verifyingContract: overrides.verifyingContract ?? (await f.freeze.getAddress()),
  };
  const types = {
    Approval: [
      { name: "id", type: "uint256" },
      { name: "deadline", type: "uint64" },
      { name: "noticeHash", type: "bytes32" },
      { name: "nonce", type: "uint256" },
    ],
  };
  return signer.signTypedData(domain, types, {
    id: requestId,
    deadline,
    noticeHash: overrides.noticeHash ?? NOTICE,
    nonce: await f.freeze.nonces(requestId),
  });
}

async function drafted() {
  const f = await deployAll();
  await f.cases.connect(f.investigator).openCase(id("ref"), id("meta"));
  await f.freeze.connect(f.investigator).draft(1, VASP, WALLETS, 500000, NOTICE, "cid");
  const deadline = (await time.latest()) + 86400;
  return { ...f, deadline };
}

async function approved() {
  const f = await drafted();
  await f.freeze.approve(1, f.deadline, await sign(f, f.supervisor, 1, f.deadline));
  return f;
}

async function acknowledged() {
  const f = await approved();
  await f.freeze.connect(f.officer).acknowledge(1);
  return f;
}

const state = async (f: Fixture) => (await f.freeze.getRequest(1)).state;

describe("FreezeRequestManager", () => {
  describe("draft", () => {
    it("stores the request and emits", async () => {
      const f = await loadFixture(drafted);
      await expect(f.freeze.connect(f.investigator).draft(1, VASP, WALLETS, 1, NOTICE, "cid2"))
        .to.emit(f.freeze, "Drafted")
        .withArgs(2n, 1n, VASP, NOTICE, "cid2");
      const r = await f.freeze.getRequest(1);
      expect([r.caseId, r.vaspId, r.walletsHash, r.amountInr, r.noticeHash, r.state]).to.deep.equal([
        1n, VASP, WALLETS, 500000n, NOTICE, DRAFTED,
      ]);
    });

    it("needs the investigator role", async () => {
      const f = await loadFixture(drafted);
      await expect(
        f.freeze.connect(f.supervisor).draft(1, VASP, WALLETS, 1, NOTICE, "cid"),
      ).to.be.revertedWithCustomError(f.freeze, "NotAuthorised");
    });

    it("needs an existing, open case and non-empty values", async () => {
      const f = await loadFixture(drafted);
      const m = f.freeze.connect(f.investigator);
      await expect(m.draft(9, VASP, WALLETS, 1, NOTICE, "cid")).to.be.revertedWithCustomError(f.cases, "UnknownCase");
      for (const [v, w, n] of [
        [ethers.ZeroHash, WALLETS, NOTICE],
        [VASP, ethers.ZeroHash, NOTICE],
        [VASP, WALLETS, ethers.ZeroHash],
      ]) {
        await expect(m.draft(1, v, w, 1, n, "cid")).to.be.revertedWithCustomError(f.freeze, "EmptyValue");
      }
      await f.cases.connect(f.investigator).setStatus(1, 2);
      await expect(m.draft(1, VASP, WALLETS, 1, NOTICE, "cid")).to.be.revertedWithCustomError(f.freeze, "CaseClosed");
    });
  });

  describe("approve", () => {
    it("accepts a supervisor signature relayed by anyone", async () => {
      const f = await loadFixture(drafted);
      const sig = await sign(f, f.supervisor, 1, f.deadline);
      await expect(f.freeze.connect(f.outsider).approve(1, f.deadline, sig))
        .to.emit(f.freeze, "Approved")
        .withArgs(1n, f.supervisor.address, f.deadline);
      expect(await state(f)).to.equal(APPROVED);
      expect(await f.freeze.nonces(1)).to.equal(1n);
    });

    it("rejects a signer without the supervisor role", async () => {
      const f = await loadFixture(drafted);
      const sig = await sign(f, f.investigator, 1, f.deadline);
      await expect(f.freeze.approve(1, f.deadline, sig)).to.be.revertedWithCustomError(f.freeze, "NotAuthorised");
    });

    it("rejects a signature replayed on the same request", async () => {
      const f = await loadFixture(drafted);
      const sig = await sign(f, f.supervisor, 1, f.deadline);
      await f.freeze.approve(1, f.deadline, sig);
      await expect(f.freeze.approve(1, f.deadline, sig)).to.be.revertedWithCustomError(f.freeze, "WrongState");
    });

    it("rejects a signature made for another request, contract, chain, notice or deadline", async () => {
      const f = await loadFixture(drafted);
      const sig = await sign(f, f.supervisor, 1, f.deadline);
      await f.freeze.connect(f.investigator).draft(1, VASP, WALLETS, 1, NOTICE, "cid");
      const otherContract = await sign(f, f.supervisor, 1, f.deadline, { verifyingContract: f.outsider.address });
      const otherChain = await sign(f, f.supervisor, 1, f.deadline, { chainId: 1 });
      const otherNotice = await sign(f, f.supervisor, 1, f.deadline, { noticeHash: id("forged") });
      for (const [requestId, deadline, signature] of [
        [2, f.deadline, sig],
        [1, f.deadline, otherContract],
        [1, f.deadline, otherChain],
        [1, f.deadline, otherNotice],
        [1, f.deadline + 1, sig],
      ] as const) {
        await expect(f.freeze.approve(requestId, deadline, signature)).to.be.revertedWithCustomError(
          f.freeze,
          "NotAuthorised",
        );
      }
    });

    it("rejects a revoked supervisor", async () => {
      const f = await loadFixture(drafted);
      const sig = await sign(f, f.supervisor, 1, f.deadline);
      await f.roles.revokeOfficer(f.supervisor, ROLE.supervisor);
      await expect(f.freeze.approve(1, f.deadline, sig)).to.be.revertedWithCustomError(f.freeze, "NotAuthorised");
    });

    it("rejects a past deadline, an unknown request and a closed case", async () => {
      const f = await loadFixture(drafted);
      const past = (await time.latest()) - 1;
      await expect(
        f.freeze.approve(1, past, await sign(f, f.supervisor, 1, past)),
      ).to.be.revertedWithCustomError(f.freeze, "InvalidDeadline");
      const sig = await sign(f, f.supervisor, 1, f.deadline);
      await expect(f.freeze.approve(9, f.deadline, sig)).to.be.revertedWithCustomError(f.freeze, "WrongState");
      await f.cases.connect(f.investigator).setStatus(1, 2);
      await expect(f.freeze.approve(1, f.deadline, sig)).to.be.revertedWithCustomError(f.freeze, "CaseClosed");
    });
  });

  describe("acknowledge", () => {
    it("is done by an officer of the addressed VASP", async () => {
      const f = await loadFixture(approved);
      await expect(f.freeze.connect(f.officer).acknowledge(1))
        .to.emit(f.freeze, "Acknowledged")
        .withArgs(1n, f.officer.address);
      expect(await state(f)).to.equal(ACKNOWLEDGED);
    });

    it("rejects other VASPs and non-officers", async () => {
      const f = await loadFixture(approved);
      for (const who of [f.otherOfficer, f.investigator]) {
        await expect(f.freeze.connect(who).acknowledge(1)).to.be.revertedWithCustomError(f.freeze, "NotAuthorised");
      }
    });

    it("rejects the wrong state", async () => {
      const f = await loadFixture(drafted);
      await expect(f.freeze.connect(f.officer).acknowledge(1)).to.be.revertedWithCustomError(f.freeze, "WrongState");
    });
  });

  describe("respond", () => {
    it("records the outcome", async () => {
      const f = await loadFixture(acknowledged);
      await expect(f.freeze.connect(f.officer).respond(1, 1, RESPONSE))
        .to.emit(f.freeze, "Responded")
        .withArgs(1n, 1, RESPONSE);
      expect(await state(f)).to.equal(RESPONDED);
    });

    it("rejects other VASPs, bad outcomes and empty responses", async () => {
      const f = await loadFixture(acknowledged);
      await expect(
        f.freeze.connect(f.otherOfficer).respond(1, 0, RESPONSE),
      ).to.be.revertedWithCustomError(f.freeze, "NotAuthorised");
      await expect(
        f.freeze.connect(f.officer).respond(1, 3, RESPONSE),
      ).to.be.revertedWithCustomError(f.freeze, "InvalidOutcome");
      await expect(
        f.freeze.connect(f.officer).respond(1, 0, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(f.freeze, "EmptyValue");
    });

    it("rejects the wrong state, including a second response", async () => {
      const f = await loadFixture(approved);
      const officer = f.freeze.connect(f.officer);
      await expect(officer.respond(1, 0, RESPONSE)).to.be.revertedWithCustomError(f.freeze, "WrongState");
      await officer.acknowledge(1);
      await officer.respond(1, 0, RESPONSE);
      await expect(officer.respond(1, 0, RESPONSE)).to.be.revertedWithCustomError(f.freeze, "WrongState");
    });
  });

  describe("escalate", () => {
    for (const [name, fixture] of [["approved", approved], ["acknowledged", acknowledged]] as const) {
      it(`lets anyone escalate an ${name} request after the deadline`, async () => {
        const f = await loadFixture(fixture);
        await time.increaseTo(f.deadline + 1);
        await expect(f.freeze.connect(f.outsider).escalate(1)).to.emit(f.freeze, "Escalated").withArgs(1n);
        expect(await state(f)).to.equal(ESCALATED);
      });
    }

    it("waits until the deadline has passed", async () => {
      const f = await loadFixture(approved);
      await time.setNextBlockTimestamp(f.deadline);
      await expect(f.freeze.escalate(1)).to.be.revertedWithCustomError(f.freeze, "DeadlineNotPassed");
    });

    it("rejects drafted and responded requests", async () => {
      const f = await loadFixture(drafted);
      await expect(f.freeze.escalate(1)).to.be.revertedWithCustomError(f.freeze, "WrongState");
      const g = await loadFixture(acknowledged);
      await g.freeze.connect(g.officer).respond(1, 0, RESPONSE);
      await time.increaseTo(g.deadline + 1);
      await expect(g.freeze.escalate(1)).to.be.revertedWithCustomError(g.freeze, "WrongState");
    });
  });
});

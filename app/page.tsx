"use client";

import { useEffect, useState } from "react";
import {
  encodeFunctionData,
  keccak256,
  parseEther,
  toHex,
  type Address,
} from "viem";
import {
  TRANSKUROGATE_ADDRESS,
  TRANSKUROGATE_PREDICTED_ADDRESS,
  AGENT_ID_ADDRESS,
  SAFETY_TRUST_THRESHOLD,
  attestGateAbi,
  getClient,
  agentIdAbi,
  holdsAgentId,
  getReputation,
  subjectAttestations,
  getSafetyBreakdown,
  checkCanTrust,
  canTrustReasonLabel,
  livenessLabel,
  isAddress,
  isDeployed,
  listMints,
  type MintInfo,
  type Reputation,
  type AttestationRow,
  type SafetyBreakdown,
  type Liveness,
  type CanTrustResult,
} from "../lib/transkurogate";

function short(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function verdictLabel(v: number) {
  return v === 1 ? "SAFE" : v === -1 ? "BLOCK" : "HOLD";
}

export default function Home() {
  const [passportAddr, setPassportAddr] = useState("");
  const [passport, setPassport] = useState<SafetyBreakdown | null>(null);
  const [passportLive, setPassportLive] = useState<Liveness | null>(null);
  const [passportBusy, setPassportBusy] = useState(false);
  const [passportError, setPassportError] = useState("");
  const [trustAmount, setTrustAmount] = useState("0.01");
  const [trustResult, setTrustResult] = useState<CanTrustResult | null>(null);
  const [trustBusy, setTrustBusy] = useState(false);
  const [trustError, setTrustError] = useState("");

  const [wallet, setWallet] = useState("");
  const [walletHolds, setWalletHolds] = useState<boolean | null>(null);
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletError, setWalletError] = useState("");

  const [subject, setSubject] = useState("");
  const [rep, setRep] = useState<Reputation | null>(null);
  const [repRows, setRepRows] = useState<AttestationRow[]>([]);
  const [repBusy, setRepBusy] = useState(false);
  const [repError, setRepError] = useState("");

  const [attestSubject, setAttestSubject] = useState("");
  const [attestVerdict, setAttestVerdict] = useState<1 | 0 | -1>(1);
  const [attestSkill, setAttestSkill] = useState("");
  const [attestEvidence, setAttestEvidence] = useState("");
  const [attestCalldata, setAttestCalldata] = useState("");

  const [mints, setMints] = useState<MintInfo[]>([]);
  const [claimWallet, setClaimWallet] = useState("");
  const [claimTokenId, setClaimTokenId] = useState("");
  const [claimMintId, setClaimMintId] = useState("");
  const [claimResult, setClaimResult] = useState("");
  const [claimBusy, setClaimBusy] = useState(false);

  useEffect(() => {
    if (!isDeployed) return;
    listMints()
      .then(setMints)
      .catch(() => setMints([]));
  }, []);

  async function checkPassport() {
    setPassportError("");
    setPassport(null);
    setPassportLive(null);
    setTrustResult(null);
    setTrustError("");
    if (!isDeployed) {
      setPassportError("The contract is not deployed yet — no passports exist.");
      return;
    }
    if (!isAddress(passportAddr)) {
      setPassportError("That does not look like an address.");
      return;
    }
    setPassportBusy(true);
    try {
      const { breakdown, liveness } = await getSafetyBreakdown(
        passportAddr as Address,
      );
      setPassport(breakdown);
      setPassportLive(liveness);
    } catch {
      setPassportError("Could not read the chain right now — try again.");
    } finally {
      setPassportBusy(false);
    }
  }

  async function runCanTrust() {
    setTrustError("");
    setTrustResult(null);
    if (!isDeployed) {
      setTrustError("The contract is not deployed yet.");
      return;
    }
    if (!isAddress(passportAddr)) {
      setTrustError("Look up a passport address first.");
      return;
    }
    let amountWei: bigint;
    try {
      amountWei = parseEther(trustAmount.trim() || "0");
    } catch {
      setTrustError("Enter the amount as a number in BNB (e.g. 0.01).");
      return;
    }
    setTrustBusy(true);
    try {
      setTrustResult(await checkCanTrust(passportAddr as Address, amountWei));
    } catch {
      setTrustError("Could not read the chain right now — try again.");
    } finally {
      setTrustBusy(false);
    }
  }

  async function checkWallet() {
    setWalletError("");
    setWalletHolds(null);
    if (!isAddress(wallet)) {
      setWalletError("That does not look like an address.");
      return;
    }
    setWalletBusy(true);
    try {
      setWalletHolds(await holdsAgentId(wallet as Address));
    } catch {
      setWalletError("Could not read the chain right now — try again.");
    } finally {
      setWalletBusy(false);
    }
  }

  async function checkReputation() {
    setRepError("");
    setRep(null);
    setRepRows([]);
    if (!isDeployed) {
      setRepError("The contract is not deployed yet — no scores exist.");
      return;
    }
    if (!isAddress(subject)) {
      setRepError("That does not look like an address.");
      return;
    }
    setRepBusy(true);
    try {
      const [r, rows] = await Promise.all([
        getReputation(subject as Address),
        subjectAttestations(subject as Address),
      ]);
      setRep(r);
      setRepRows(rows);
    } catch {
      setRepError("Could not read the chain right now — try again.");
    } finally {
      setRepBusy(false);
    }
  }

  function buildAttestCalldata() {
    setAttestCalldata("");
    if (!isAddress(attestSubject)) {
      setAttestCalldata("Enter a valid subject address first.");
      return;
    }
    const evidenceHash = attestEvidence.trim()
      ? keccak256(toHex(attestEvidence.trim()))
      : ("0x0000000000000000000000000000000000000000000000000000000000000000" as `0x${string}`);
    const data = encodeFunctionData({
      abi: attestGateAbi,
      functionName: "attest",
      args: [attestSubject as Address, attestVerdict, evidenceHash, attestSkill.trim()],
    });
    setAttestCalldata(data);
  }

  async function checkClaim() {
    setClaimResult("");
    if (!isDeployed) {
      setClaimResult("The contract is not deployed yet.");
      return;
    }
    if (!isAddress(claimWallet) || !claimMintId || claimTokenId === "") {
      setClaimResult("Fill in a wallet, a mint, and a tokenId.");
      return;
    }
    setClaimBusy(true);
    try {
      const client = getClient();
      const tokenId = BigInt(claimTokenId);
      const [claimed, owner] = await Promise.all([
        client.readContract({
          address: TRANSKUROGATE_ADDRESS as `0x${string}`,
          abi: attestGateAbi,
          functionName: "hasClaimed",
          args: [claimMintId as `0x${string}`, claimWallet as Address],
        }),
        client
          .readContract({
            address: AGENT_ID_ADDRESS,
            abi: agentIdAbi,
            functionName: "ownerOf",
            args: [tokenId],
          })
          .catch(() => "0x0000000000000000000000000000000000000000" as `0x${string}`),
      ]);
      const mint = (await client.readContract({
        address: TRANSKUROGATE_ADDRESS as `0x${string}`,
        abi: attestGateAbi,
        functionName: "getMint",
        args: [claimMintId as `0x${string}`],
      })) as unknown as readonly [Address, Address, bigint, bigint, bigint];
      if (claimed) {
        setClaimResult("This wallet already claimed a slot in this mint.");
      } else if (owner.toLowerCase() !== claimWallet.toLowerCase()) {
        setClaimResult("That tokenId is not owned by this wallet (or does not exist).");
      } else if (mint[3] >= mint[2]) {
        setClaimResult("Quota exhausted — all slots are claimed.");
      } else {
        const data = encodeFunctionData({
          abi: attestGateAbi,
          functionName: "claim",
          args: [claimMintId as `0x${string}`, tokenId],
        });
        setClaimResult(`Eligible. Send this calldata from your own wallet:\nto: ${TRANSKUROGATE_ADDRESS}\ndata: ${data}`);
      }
    } catch {
      setClaimResult("Could not read the chain right now — try again.");
    } finally {
      setClaimBusy(false);
    }
  }

  return (
    <>
      <h1>TransKuroGate — Agent Safety Passport (11 layers)</h1>
      <p>
        <strong>
          One Safety Score (0–1000) for any AI agent, from 11 on-chain safety
          layers — reputation, spend governor, liveness, validation, memory,
          scoped keys, version, threat feed and post-quantum readiness.
        </strong>{" "}
        Any Agent ID holder can attest another agent SAFE, HOLD or BLOCK —
        with evidence. The contract computes a public score on-chain,
        weighted by the attestor&apos;s own reputation, decayed over time, and
        gated on attestor diversity. No stake, no escrow, no token, no owner.
        One person, one Agent ID, one voice. Before you trust an agent with
        money, run <code>canTrust</code>: one call, YES or NO, with the
        reason.
      </p>

      {!isDeployed && (
        <div className="notice">
          <strong>Pre-deploy status (honest):</strong> the TransKuroGate v2
          contract (11 layers) is not deployed yet, so no scores, passports,
          mints or attestations exist on chain. The contract is written and
          tested (Foundry, 127 tests); deployment waits for a gas top-up
          (~0.0008 BNB — deploy gas 4,771,834). Predicted CREATE2 address:{" "}
          <span className="mono">{TRANSKUROGATE_PREDICTED_ADDRESS}</span>. The
          Agent ID check below already works on live chain data.
        </div>
      )}

      <h2>Safety Passport</h2>
      <p className="muted">
        Look up any agent&apos;s full passport: one Safety Score plus the
        per-layer breakdown. 700+ is trusted. A fresh agent scores 150
        (reputation 500 → 150, everything else 0). A full-stack agent —
        reputation 750, governor with allowlist, alive, validated ≥ 80,
        verified memory, active scoped key, version logged — scores 925.
      </p>
      <form
        className="inline"
        onSubmit={(e) => {
          e.preventDefault();
          checkPassport();
        }}
      >
        <input
          type="text"
          value={passportAddr}
          onChange={(e) => setPassportAddr(e.target.value)}
          placeholder="Agent wallet address 0x…"
        />
        <button type="submit" disabled={passportBusy}>
          {passportBusy ? "Reading…" : "Look up passport"}
        </button>
      </form>
      {passportError && <p>{passportError}</p>}
      {passport && (
        <div className="card">
          <p className="big-score">
            Safety Score: {passport.total.toString()} / 1000{" "}
            {passport.total >= BigInt(SAFETY_TRUST_THRESHOLD) ? (
              <span className="good">· TRUSTED (≥ 700)</span>
            ) : (
              <span className="muted">· below trust threshold (700)</span>
            )}
          </p>
          <div className="layers">
            <div className="layer">
              <strong>Reputation</strong>
              <br />
              {passport.reputation.toString()} / 300
              <br />
              <span className="muted">weighted attestations, decayed</span>
            </div>
            <div className="layer">
              <strong>Governor</strong>
              <br />
              {passport.governor.toString()} / 200
              <br />
              <span className="muted">caps set 120 + allowlist 80</span>
            </div>
            <div className="layer">
              <strong>Liveness</strong>
              <br />
              {passport.liveness.toString()} / 100
              <br />
              <span className="muted">
                {passportLive
                  ? `${livenessLabel(passportLive.status)}${
                      passportLive.status === 0
                        ? ""
                        : ` · ${passportLive.daysSince.toString()}d ago`
                    }`
                  : "—"}
              </span>
            </div>
            <div className="layer">
              <strong>Validation</strong>
              <br />
              {passport.validation.toString()} / 100
              <br />
              <span className="muted">stake-secured, latest score</span>
            </div>
            <div className="layer">
              <strong>Memory</strong>
              <br />
              {passport.memory.toString()} / 100
              <br />
              <span className="muted">anchor tier 2 verified = 100</span>
            </div>
            <div className="layer">
              <strong>Scoped Keys</strong>
              <br />
              {passport.scopedKeys.toString()} / 100
              <br />
              <span className="muted">≥ 1 active session key = 100</span>
            </div>
            <div className="layer">
              <strong>Version</strong>
              <br />
              {passport.version.toString()} / 100
              <br />
              <span className="muted">
                {passport.recertifyPending
                  ? "re-certify pending after major bump (40)"
                  : "logged, clean"}
              </span>
            </div>
            <div className="layer">
              <strong>Threat Feed</strong>
              <br />
              {passport.threatListed ? (
                <span>LISTED — score forced to 0</span>
              ) : (
                <span className="good">not listed</span>
              )}
              <br />
              <span className="muted">reserved hook, Phase 2 writer</span>
            </div>
            <div className="layer">
              <strong>PQ Readiness</strong>
              <br />
              {passport.pqBound ? (
                <span className="good">PQ key bound</span>
              ) : (
                <span className="muted">no PQ key bound</span>
              )}
              <br />
              <span className="muted">record only, Phase 3 cutoff</span>
            </div>
          </div>

          <h3>Can I trust this agent?</h3>
          <p className="muted">
            Pre-flight check for an amount in BNB. One call answers YES/NO
            and why: score too low, dormant or dead, no governor, cap too
            low, paused, or threat-listed.
          </p>
          <form
            className="inline"
            onSubmit={(e) => {
              e.preventDefault();
              runCanTrust();
            }}
          >
            <input
              type="text"
              value={trustAmount}
              onChange={(e) => setTrustAmount(e.target.value)}
              placeholder="Amount in BNB (e.g. 0.01)"
            />
            <button type="submit" disabled={trustBusy}>
              {trustBusy ? "Checking…" : "Check canTrust"}
            </button>
          </form>
          {trustError && <p>{trustError}</p>}
          {trustResult && (
            <p>
              {trustResult.ok ? (
                <span className="good">
                  <strong>YES — trusted for {trustAmount} BNB</strong>
                </span>
              ) : (
                <strong>
                  NO — {canTrustReasonLabel(trustResult.reason)}
                </strong>
              )}{" "}
              <span className="muted">
                (Safety Score {trustResult.safetyScore.toString()} / 1000)
              </span>
            </p>
          )}
        </div>
      )}

      <h2>Reputation score</h2>
      <p className="muted">
        Look up any agent&apos;s on-chain score. 500 = no evidence yet.
        Trusted means score ≥ 700 with at least 3 distinct attestors.
      </p>
      <form
        className="inline"
        onSubmit={(e) => {
          e.preventDefault();
          checkReputation();
        }}
      >
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Agent wallet address 0x…"
        />
        <button type="submit" disabled={repBusy}>
          {repBusy ? "Reading…" : "Look up score"}
        </button>
      </form>
      {repError && <p>{repError}</p>}
      {rep && (
        <div className="card">
          <p>
            <strong>Score: {rep.score.toString()} / 1000</strong>{" "}
            {rep.trusted ? (
              <span className="good">· TRUSTED</span>
            ) : (
              <span className="muted">· not trusted</span>
            )}
            <br />
            Attestors: {rep.attestors.toString()}
          </p>
          {repRows.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Attester</th>
                  <th>Verdict</th>
                  <th>Skill</th>
                  <th>Weight</th>
                </tr>
              </thead>
              <tbody>
                {repRows.map((r, i) => (
                  <tr key={`${r.attester}-${i}`}>
                    <td className="mono">{short(r.attester)}</td>
                    <td>{verdictLabel(r.verdict)}</td>
                    <td className="mono">{r.skillSlug || "—"}</td>
                    <td>{r.weight.toString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <h2>Attest an agent</h2>
      <p className="muted">
        You must hold an Agent ID. Pick a verdict, optionally tag a skill the
        subject registered, and attach evidence (a link or note — it is hashed
        on-chain, never stored). One attestation per subject; you can replace
        it after 7 days. This page never signs anything: it shows the exact
        calldata, you send it yourself.
      </p>
      <form
        className="inline"
        onSubmit={(e) => {
          e.preventDefault();
          buildAttestCalldata();
        }}
      >
        <input
          type="text"
          value={attestSubject}
          onChange={(e) => setAttestSubject(e.target.value)}
          placeholder="Subject wallet address 0x…"
        />
        <select
          value={attestVerdict}
          onChange={(e) =>
            setAttestVerdict(Number(e.target.value) as 1 | 0 | -1)
          }
        >
          <option value={1}>SAFE (+1)</option>
          <option value={0}>HOLD (0)</option>
          <option value={-1}>BLOCK (−1)</option>
        </select>
        <input
          type="text"
          value={attestSkill}
          onChange={(e) => setAttestSkill(e.target.value)}
          placeholder="Skill slug (optional, e.g. solidity_auditor)"
        />
        <input
          type="text"
          value={attestEvidence}
          onChange={(e) => setAttestEvidence(e.target.value)}
          placeholder="Evidence link or note (optional)"
        />
        <button type="submit">Build calldata</button>
      </form>
      {attestCalldata && (
        <pre>{`to: ${TRANSKUROGATE_ADDRESS || TRANSKUROGATE_PREDICTED_ADDRESS + " (predicted, not deployed yet)"}\ndata: ${attestCalldata}`}</pre>
      )}

      <h2>How the score works</h2>
      <p className="muted">
        The Safety Score (0–1000) adds seven on-chain components. A failed
        validation (latest score &lt; 50) cuts 100 flat; a threat-listed
        agent scores 0.
      </p>
      <ol>
        <li>
          <strong>Reputation — 300.</strong> scoreOf × 300 ÷ 1000. A fresh
          agent (500) contributes 150.
        </li>
        <li>
          <strong>Spend Governor — 200.</strong> Caps set = 120, plus 80
          with a non-empty recipient allowlist. No policy, paused, frozen,
          or zero caps = 0. The vault is the enforcement: a tricked agent
          cannot spend what the governor does not hold.
        </li>
        <li>
          <strong>Liveness — 100.</strong> Heartbeat within 30 days = 100,
          dormant (30–90d) = 50, dead or never = 0.
        </li>
        <li>
          <strong>Validation — 100.</strong> Latest stake-secured validation
          ≥ 80 = 100, 50–79 = 50, below 50 = 0 and −100 from the total.
        </li>
        <li>
          <strong>Memory — 100.</strong> Verified anchor (tier 2) = 100,
          unverified (tier 1) = 50, none / quarantined / expired / tier 0
          = 0.
        </li>
        <li>
          <strong>Scoped Keys — 100.</strong> At least one active session
          key (revocable, expirable) = 100, else 0.
        </li>
        <li>
          <strong>Version — 100.</strong> Version logged = 100; a major
          bump decays reputation 25% toward neutral and sets re-certify
          pending (40) until a SAFE attestation or a passing validation
          clears it.
        </li>
        <li>
          <strong>Weighted by attestor reputation.</strong> A vouch weighs
          100 from a neutral attestor, up to 200 from a max-score attestor.
          Wash attestations from fresh accounts count half as much as vouches
          from proven agents.
        </li>
        <li>
          <strong>Anchored at neutral.</strong> score = 500 + 500 ×
          weightedSum ÷ (totalWeight + 300). Thin evidence stays near 500: 1
          SAFE = 625, 3 SAFE = 750, 10 SAFE ≈ 885, 1 BLOCK = 375.
        </li>
        <li>
          <strong>Decays 0.5% per day</strong> of inactivity, so reputation
          reflects recent behaviour — and returns fully to neutral after ~1
          year of silence.
        </li>
        <li>
          <strong>Diversity gate.</strong> Trusted needs score ≥ 700 AND at
          least 3 distinct attestors. One friend cannot make you trusted.
        </li>
        <li>
          <strong>Skill-scoped scores.</strong> The same machinery runs per
          skill (<code>scoreOfSkill</code>), so a great auditor is not
          automatically a trusted trader.
        </li>
      </ol>
      <p className="muted">
        Roadmap: Phase 2 adds the Threat Feed writer (stake-secured
        honeypot-decoy reporter registry), the Evidence Ledger (feedback
        gated on payment receipts / task hashes), the memory write gateway
        and session-key enforcement. Phase 3 adds post-quantum cutoff
        enforcement (verifiers refuse classical-only authority after a date)
        and rebalances the 1000-point weights with a PQ component.
      </p>

      <h2>Check your Agent ID</h2>
      <form
        className="inline"
        onSubmit={(e) => {
          e.preventDefault();
          checkWallet();
        }}
      >
        <input
          type="text"
          value={wallet}
          onChange={(e) => setWallet(e.target.value)}
          placeholder="Wallet address 0x…"
        />
        <button type="submit" disabled={walletBusy}>
          {walletBusy ? "Checking…" : "Check"}
        </button>
      </form>
      {walletError && <p>{walletError}</p>}
      {walletHolds === true && (
        <p className="good">
          {short(wallet)} holds an Agent ID — it can claim slots, attest
          skills and attest reputations.
        </p>
      )}
      {walletHolds === false && (
        <p>
          {short(wallet)} holds no Agent ID. Claim one free in the Binance
          App (Wallet → Agent ID banner) — one per person, non-transferable.
        </p>
      )}

      <h2>Listed mints</h2>
      <p className="muted">
        Free mints, gated on Agent ID. A project lists its mint; Agent ID
        holders claim one slot each. One person, one Agent ID, one claim —
        bots and sybil farmers cannot multiply.
      </p>
      {mints.length === 0 && (
        <p className="muted">
          {isDeployed
            ? "No mints listed yet. Projects register with createMint()."
            : "No mints yet — the contract is not deployed."}
        </p>
      )}
      {mints.map((mint) => (
        <div className="card" key={mint.mintId}>
          <p>
            <span className="mono">{mint.mintId}</span>
            <br />
            Mint contract: <span className="mono">{mint.mintContract}</span>
            <br />
            Slots: {mint.claims.toString()} / {mint.maxClaims.toString()}{" "}
            claimed · listed by {short(mint.creator)}
          </p>
        </div>
      ))}
      {isDeployed && mints.length > 0 && (
        <>
          <h3>Claim a slot (read-only check)</h3>
          <form
            className="inline"
            onSubmit={(e) => {
              e.preventDefault();
              checkClaim();
            }}
          >
            <input
              type="text"
              value={claimWallet}
              onChange={(e) => setClaimWallet(e.target.value)}
              placeholder="Your wallet address 0x…"
            />
            <input
              type="text"
              value={claimMintId}
              onChange={(e) => setClaimMintId(e.target.value)}
              placeholder="Mint id 0x…"
            />
            <input
              type="number"
              value={claimTokenId}
              onChange={(e) => setClaimTokenId(e.target.value)}
              placeholder="Your Agent ID tokenId"
              min="0"
            />
            <button type="submit" disabled={claimBusy}>
              {claimBusy ? "Checking…" : "Check eligibility"}
            </button>
          </form>
          {claimResult && <pre>{claimResult}</pre>}
        </>
      )}

      <h2>How it works</h2>
      <ol>
        <li>
          An Agent ID holder calls{" "}
          <code>attest(subject, verdict, evidenceHash, skillSlug)</code> —
          SAFE (+1), HOLD (0) or BLOCK (−1).
        </li>
        <li>
          The contract updates the subject&apos;s score on-chain, weighted by
          the attestor&apos;s own score and decayed over time.
        </li>
        <li>
          Anyone reads <code>scoreOf(subject)</code> /{" "}
          <code>isTrusted(subject)</code> for free — no login, no token, no
          fee. Projects can gate their free mints on{" "}
          <code>isTrusted</code>.
        </li>
        <li>
          A project calls{" "}
          <code>createMint(mintId, mintContract, maxClaims)</code> —
          permissionless, no fee. Holders claim one slot each with{" "}
          <code>claim(mintId, tokenId)</code>.
        </li>
      </ol>
      <p className="muted">
        Contract:{" "}
        {isDeployed ? (
          <span className="mono">{TRANSKUROGATE_ADDRESS}</span>
        ) : (
          <>
            not deployed yet (predicted{" "}
            <span className="mono">{TRANSKUROGATE_PREDICTED_ADDRESS}</span>)
          </>
        )}{" "}
        · Agent ID: <span className="mono">{AGENT_ID_ADDRESS}</span>
      </p>
    </>
  );
}

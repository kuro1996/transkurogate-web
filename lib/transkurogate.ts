import {
  createPublicClient,
  http,
  parseAbi,
  parseAbiItem,
  type Address,
} from "viem";
import { bsc } from "viem/chains";

/** SPACE ID Agent ID (ERC-721, non-transferable) on BSC. */
export const AGENT_ID_ADDRESS =
  "0x60b9262456de011f7d15a54cdd8c48baaa8b022f" as Address;

/** TransKuroGate contract address on BSC — empty until deploy. */
export const TRANSKUROGATE_ADDRESS = (
  process.env.NEXT_PUBLIC_TRANSKUROGATE_ADDRESS || ""
) as Address | "";

/** Deploy block of TransKuroGate — empty until deploy. */
export const TRANSKUROGATE_DEPLOY_BLOCK = process.env
  .NEXT_PUBLIC_TRANSKUROGATE_DEPLOY_BLOCK
  ? BigInt(process.env.NEXT_PUBLIC_TRANSKUROGATE_DEPLOY_BLOCK)
  : undefined;

/** Predicted CREATE2 address (Phase 2 bytecode, salt "TransKuroGate-v2",
 *  factory 0x4e59b44847b379578588920cA78FbF26c0B4956C) — NOT deployed yet.
 *  Phase 1 address 0x687f…5d84 is STALE (bytecode changed). */
export const TRANSKUROGATE_PREDICTED_ADDRESS =
  "0x87628219c201871c82cb27c8a04d99561d1cf036" as Address;

export const isDeployed = TRANSKUROGATE_ADDRESS !== "";

export const agentIdAbi = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
]);

export const transKuroGateAbi = parseAbi([
  "function createMint(bytes32 mintId, address mintContract, uint256 maxClaims)",
  "function claim(bytes32 mintId, uint256 tokenId)",
  "function registerSkill(string skillSlug)",
  "function attestSkill(address agent, string skillSlug)",
  "function attest(address subject, int8 verdict, bytes32 evidenceHash, string skillSlug)",
  "function mintExists(bytes32 mintId) view returns (bool)",
  "function getMint(bytes32 mintId) view returns (address creator, address mintContract, uint256 maxClaims, uint256 claims, uint256 createdAt)",
  "function claimsOf(bytes32 mintId) view returns (uint256)",
  "function hasClaimed(bytes32 mintId, address claimer) view returns (bool)",
  "function hasRegisteredSkillOf(address agent, string skillSlug) view returns (bool)",
  "function attestationCountOfSkill(address agent, string skillSlug) view returns (uint256)",
  "function scoreOf(address subject) view returns (uint256)",
  "function scoreOfSkill(address subject, string skillSlug) view returns (uint256)",
  "function isTrusted(address subject) view returns (bool)",
  "function attestationCountOf(address subject) view returns (uint256)",
  "function getAttestation(address attester, address subject) view returns (int8 verdict, uint256 weight, bytes32 skillHash, bytes32 evidenceHash, uint256 updatedAt)",
  // ---- Safety Passport (v2, 11 layers) ----
  "function safetyScoreOf(address agent) view returns (uint256)",
  "function safetyBreakdownOf(address agent) view returns (uint256 total, uint256 reputationScore, uint256 governor, uint256 liveness, uint256 validation, uint256 mem, uint256 keys, uint256 ver, bool threatListed_, bool recertifyPending_, bool pqBound)",
  "function canTrust(address subject, uint256 amount) view returns (bool ok, uint8 reason, uint256 safetyScore)",
  "function livenessOf(address agent) view returns (uint8 status, uint256 daysSince, uint256 lastBeat, bytes32 endpoint)",
  "function validationScoreOf(address subject) view returns (uint256 score, bool has)",
  "function validationCountOf(address subject) view returns (uint256)",
  "function memoryOf(address agent) view returns (bytes32 root, uint8 tier, uint256 expiresAt, uint256 anchoredAt, bool quarantined)",
  "function scopedKeyOf(bytes32 keyHash) view returns (address owner, uint256 cap, uint256 expiresAt, bool revoked, uint256 createdAt)",
  "function isKeyActive(bytes32 keyHash) view returns (bool)",
  "function hasActiveScopedKey(address agent) view returns (bool)",
  "function versionCountOf(address agent) view returns (uint256)",
  "function currentVersionOf(address agent) view returns (bytes32 versionHash, uint8 major, uint256 loggedAt)",
  "function isThreatListed(address agent) view returns (bool)",
  "function vaultBalanceOf(address agent) view returns (uint256)",
  "function isRecipientAllowed(address agent, address recipient) view returns (bool)",
  "function recertifyPending(address agent) view returns (bool)",
  "function pqKeyHash(address agent) view returns (bytes32)",
  "function totalMints() view returns (uint256)",
  "function totalClaims() view returns (uint256)",
  "function totalSkillsRegistered() view returns (uint256)",
  "function totalAttestations() view returns (uint256)",
  "function totalReputationAttestations() view returns (uint256)",
  // ---- Phase 2: Evidence Ledger, Threat Feed, PQ cutoff, Memory gateway ----
  "function anchorEvidence(address subject, bytes32 taskId, bytes32 evidenceHash, uint8 outcome)",
  "function challengeEvidence(bytes32 evidenceId)",
  "function resolveEvidenceChallenge(bytes32 evidenceId, bool invalid)",
  "function evidenceOf(bytes32 evidenceId) view returns (address subject, address anchorer, bytes32 taskId, bytes32 evidenceHash, uint8 outcome, uint256 weight, address challenger, bool challenged, bool invalid)",
  "function validEvidenceCount(address subject) view returns (uint256)",
  "function activeEvidenceCount(address anchorer, address subject) view returns (uint256)",
  "function flagThreat(address agent, bytes32 reasonHash)",
  "function challengeThreat(address agent)",
  "function resolveThreatChallenge(address agent, bool upheld)",
  "function unflagThreat(address agent)",
  "function registerMemoryGateway()",
  "function unregisterMemoryGateway()",
  "function anchorMemoryViaGateway(address agent, bytes32 memoryRoot, uint8 trustTier, uint256 expiresAt)",
  "function quarantineMemoryByGateway(address agent, bool quarantined)",
  "function memoryGatewayOf(address agent) view returns (address gateway, bool gatewayVerified, bool gatewayQuarantined, bool gatewayActive)",
  "function gatewayRegistered(address gateway) view returns (bool)",
  "function PQ_CUTOFF() view returns (uint256)",
  "function PQ_PENALTY() view returns (uint256)",
  "function THREAT_FLAG_TTL() view returns (uint256)",
  "function MAX_EVIDENCE_PER_PAIR() view returns (uint256)",
  "event EvidenceAnchored(address indexed subject, address indexed anchorer, bytes32 indexed taskId, bytes32 evidenceHash, uint8 outcome, uint256 weight)",
  "event EvidenceChallenged(bytes32 indexed evidenceId, address indexed challenger, address indexed subject)",
  "event EvidenceResolved(bytes32 indexed evidenceId, address indexed resolver, bool invalid)",
  "event ThreatFlagged(address indexed agent, address indexed reporter, bytes32 reasonHash)",
  "event ThreatChallenged(address indexed agent, address indexed challenger)",
  "event ThreatResolved(address indexed agent, address indexed resolver, bool upheld)",
  "event ThreatUnflagged(address indexed agent, address indexed reporter)",
  "event MemoryGatewayRegistered(address indexed gateway)",
  "event MemoryGatewayUnregistered(address indexed gateway)",
  "event MemoryAnchoredByGateway(address indexed agent, address indexed gateway, bytes32 memoryRoot, uint8 trustTier, uint256 expiresAt)",
  "event MemoryGatewayQuarantined(address indexed agent, address indexed gateway, bool quarantined)",
  "event MintCreated(bytes32 indexed mintId, address indexed creator, address indexed mintContract, uint256 maxClaims)",
  "event Claimed(bytes32 indexed mintId, address indexed claimer, uint256 tokenId)",
  "event SkillRegistered(address indexed agent, string skillSlug)",
  "event SkillAttested(address indexed attester, address indexed agent, string skillSlug)",
  "event Attested(address indexed attester, address indexed subject, int8 verdict, bytes32 evidenceHash, string skillSlug, uint256 weight)",
]);

const mintCreatedEvent = parseAbiItem(
  "event MintCreated(bytes32 indexed mintId, address indexed creator, address indexed mintContract, uint256 maxClaims)",
);
const skillRegisteredEvent = parseAbiItem(
  "event SkillRegistered(address indexed agent, string skillSlug)",
);
const attestedEvent = parseAbiItem(
  "event Attested(address indexed attester, address indexed subject, int8 verdict, bytes32 evidenceHash, string skillSlug, uint256 weight)",
);

export function getClient() {
  return createPublicClient({
    chain: bsc,
    transport: http(
      process.env.NEXT_PUBLIC_BSC_RPC || "https://bsc-dataseed.binance.org",
    ),
  });
}

export function isAddress(value: string): value is Address {
  return /^0x[0-9a-fA-F]{40}$/.test(value);
}

/** Read-only: does this wallet hold an Agent ID? (works before deploy.) */
export async function holdsAgentId(wallet: Address): Promise<boolean> {
  const client = getClient();
  const balance = await client.readContract({
    address: AGENT_ID_ADDRESS,
    abi: agentIdAbi,
    functionName: "balanceOf",
    args: [wallet],
  });
  return balance > 0n;
}

export type Reputation = {
  score: bigint;
  trusted: boolean;
  attestors: bigint;
};

/** Read-only reputation of one address (works after deploy). */
export async function getReputation(subject: Address): Promise<Reputation> {
  const client = getClient();
  const [score, trusted, attestors] = await Promise.all([
    client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: transKuroGateAbi,
      functionName: "scoreOf",
      args: [subject],
    }),
    client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: transKuroGateAbi,
      functionName: "isTrusted",
      args: [subject],
    }),
    client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: transKuroGateAbi,
      functionName: "attestationCountOf",
      args: [subject],
    }),
  ]);
  return { score, trusted, attestors };
}

export type AttestationRow = {
  attester: Address;
  verdict: number;
  evidenceHash: `0x${string}`;
  skillSlug: string;
  weight: bigint;
};

/** Attestations received by one subject, newest first (after deploy). */
export async function subjectAttestations(
  subject: Address,
): Promise<AttestationRow[]> {
  if (!isDeployed || !TRANSKUROGATE_DEPLOY_BLOCK) return [];
  const client = getClient();
  const latest = await client.getBlockNumber();
  const rows: AttestationRow[] = [];
  const CHUNK = 1000n;
  for (let from = TRANSKUROGATE_DEPLOY_BLOCK; from <= latest; from += CHUNK + 1n) {
    const to = from + CHUNK > latest ? latest : from + CHUNK;
    const logs = await client.getLogs({
      address: TRANSKUROGATE_ADDRESS as Address,
      event: attestedEvent,
      args: { subject },
      fromBlock: from,
      toBlock: to,
    });
    for (const log of logs) {
      rows.push({
        attester: log.args.attester as Address,
        verdict: log.args.verdict as number,
        evidenceHash: log.args.evidenceHash as `0x${string}`,
        skillSlug: log.args.skillSlug as string,
        weight: log.args.weight as bigint,
      });
    }
  }
  return rows.reverse();
}

export type MintInfo = {
  mintId: `0x${string}`;
  creator: Address;
  mintContract: Address;
  maxClaims: bigint;
  claims: bigint;
  createdAt: bigint;
};

/** Read MintCreated events in 1,000-block chunks (public RPC range limit). */
export async function listMints(): Promise<MintInfo[]> {
  if (!isDeployed || !TRANSKUROGATE_DEPLOY_BLOCK) return [];
  const client = getClient();
  const latest = await client.getBlockNumber();
  const mints: MintInfo[] = [];
  const CHUNK = 1000n;
  for (let from = TRANSKUROGATE_DEPLOY_BLOCK; from <= latest; from += CHUNK + 1n) {
    const to = from + CHUNK > latest ? latest : from + CHUNK;
    const logs = await client.getLogs({
      address: TRANSKUROGATE_ADDRESS as Address,
      event: mintCreatedEvent,
      fromBlock: from,
      toBlock: to,
    });
    for (const log of logs) {
      const args = log.args;
      const mint = (await client.readContract({
        address: TRANSKUROGATE_ADDRESS as Address,
        abi: transKuroGateAbi,
        functionName: "getMint",
        args: [args.mintId as `0x${string}`],
      })) as unknown as readonly [Address, Address, bigint, bigint, bigint];
      mints.push({
        mintId: args.mintId as `0x${string}`,
        creator: mint[0],
        mintContract: mint[1],
        maxClaims: mint[2],
        claims: mint[3],
        createdAt: mint[4],
      });
    }
  }
  return mints.reverse();
}

export type AgentSkill = { skillSlug: string; attestations: bigint };

/** Skills an agent registered (from SkillRegistered events) + attestation counts. */
export async function agentSkills(agent: Address): Promise<AgentSkill[]> {
  if (!isDeployed || !TRANSKUROGATE_DEPLOY_BLOCK) return [];
  const client = getClient();
  const latest = await client.getBlockNumber();
  const slugs: string[] = [];
  const CHUNK = 1000n;
  for (let from = TRANSKUROGATE_DEPLOY_BLOCK; from <= latest; from += CHUNK + 1n) {
    const to = from + CHUNK > latest ? latest : from + CHUNK;
    const logs = await client.getLogs({
      address: TRANSKUROGATE_ADDRESS as Address,
      event: skillRegisteredEvent,
      args: { agent },
      fromBlock: from,
      toBlock: to,
    });
    for (const log of logs) {
      slugs.push(log.args.skillSlug as string);
    }
  }
  const unique = [...new Set(slugs)];
  const out: AgentSkill[] = [];
  for (const skillSlug of unique) {
    const count = (await client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: transKuroGateAbi,
      functionName: "attestationCountOfSkill",
      args: [agent, skillSlug],
    })) as unknown as bigint;
    out.push({ skillSlug, attestations: count });
  }
  return out;
}

/* ---- Safety Passport (v2) helpers ---- */

/** canTrust() reason codes: 0 OK, 1 SCORE_TOO_LOW, 2 DORMANT_OR_DEAD,
 *  3 NO_GOVERNOR, 4 CAP_TOO_LOW, 5 PAUSED, 6 THREAT_LISTED (live, Phase 2). */
export const CAN_TRUST_REASONS = [
  "OK",
  "SCORE_TOO_LOW",
  "DORMANT_OR_DEAD",
  "NO_GOVERNOR",
  "CAP_TOO_LOW",
  "PAUSED",
  "THREAT_LISTED",
] as const;

export function canTrustReasonLabel(reason: number): string {
  return CAN_TRUST_REASONS[reason] ?? `UNKNOWN (${reason})`;
}

/** Liveness status codes: 0 NEVER, 1 ALIVE (<=30d), 2 DORMANT (30-90d), 3 DEAD (>90d). */
export const LIVENESS_LABELS = ["NEVER", "ALIVE", "DORMANT", "DEAD"] as const;

export function livenessLabel(status: number): string {
  return LIVENESS_LABELS[status] ?? `UNKNOWN (${status})`;
}

/** Safety trust threshold: Safety Score >= 700. */
export const SAFETY_TRUST_THRESHOLD = 700;

/** PQ cutoff (2028-01-01 UTC): after this, no PQ key = -50 points. */
export const PQ_CUTOFF = 1830211200;
/** PQ soft penalty after the cutoff. */
export const PQ_PENALTY = 50;
/** Threat flags auto-expire after 90 days. */
export const THREAT_FLAG_TTL_DAYS = 90;
/** Max active evidences one anchorer may hold about one subject. */
export const MAX_EVIDENCE_PER_PAIR = 3;

export type SafetyBreakdown = {
  total: bigint;
  reputation: bigint;
  governor: bigint;
  liveness: bigint;
  validation: bigint;
  memory: bigint;
  scopedKeys: bigint;
  version: bigint;
  threatListed: boolean;
  recertifyPending: boolean;
  pqBound: boolean;
};

export type Liveness = {
  status: number;
  daysSince: bigint;
  lastBeat: bigint;
  endpoint: `0x${string}`;
};

/** Full Safety Passport breakdown of one address (works after deploy). */
export async function getSafetyBreakdown(
  subject: Address,
): Promise<{ breakdown: SafetyBreakdown; liveness: Liveness }> {
  const client = getClient();
  const [raw, live] = await Promise.all([
    client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: transKuroGateAbi,
      functionName: "safetyBreakdownOf",
      args: [subject],
    }),
    client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: transKuroGateAbi,
      functionName: "livenessOf",
      args: [subject],
    }),
  ]);
  const b = raw as unknown as readonly [
    bigint, bigint, bigint, bigint, bigint, bigint, bigint, bigint,
    boolean, boolean, boolean,
  ];
  const l = live as unknown as readonly [number, bigint, bigint, `0x${string}`];
  return {
    breakdown: {
      total: b[0],
      reputation: b[1],
      governor: b[2],
      liveness: b[3],
      validation: b[4],
      memory: b[5],
      scopedKeys: b[6],
      version: b[7],
      threatListed: b[8],
      recertifyPending: b[9],
      pqBound: b[10],
    },
    liveness: {
      status: l[0],
      daysSince: l[1],
      lastBeat: l[2],
      endpoint: l[3],
    },
  };
}

export type CanTrustResult = {
  ok: boolean;
  reason: number;
  safetyScore: bigint;
};

/** Pre-flight check: can this agent be trusted for `amount` (wei)? */
export async function checkCanTrust(
  subject: Address,
  amountWei: bigint,
): Promise<CanTrustResult> {
  const client = getClient();
  const r = (await client.readContract({
    address: TRANSKUROGATE_ADDRESS as Address,
    abi: transKuroGateAbi,
    functionName: "canTrust",
    args: [subject, amountWei],
  })) as unknown as readonly [boolean, number, bigint];
  return { ok: r[0], reason: r[1], safetyScore: r[2] };
}

/* ---- Phase 2 read helpers ---- */

export type EvidenceRecord = {
  subject: Address;
  anchorer: Address;
  taskId: `0x${string}`;
  evidenceHash: `0x${string}`;
  outcome: number;
  weight: bigint;
  challenger: Address;
  challenged: boolean;
  invalid: boolean;
};

/** Number of valid (not invalid) evidence records about one subject. */
export async function getValidEvidenceCount(subject: Address): Promise<bigint> {
  const client = getClient();
  return client.readContract({
    address: TRANSKUROGATE_ADDRESS as Address,
    abi: transKuroGateAbi,
    functionName: "validEvidenceCount",
    args: [subject],
  });
}

/** Gateway data of one agent's memory anchor (Phase 2). */
export async function getMemoryGateway(subject: Address): Promise<{
  gateway: Address;
  gatewayVerified: boolean;
  gatewayQuarantined: boolean;
  gatewayActive: boolean;
}> {
  const client = getClient();
  const r = (await client.readContract({
    address: TRANSKUROGATE_ADDRESS as Address,
    abi: transKuroGateAbi,
    functionName: "memoryGatewayOf",
    args: [subject],
  })) as unknown as readonly [Address, boolean, boolean, boolean];
  return {
    gateway: r[0],
    gatewayVerified: r[1],
    gatewayQuarantined: r[2],
    gatewayActive: r[3],
  };
}

/** PQ status of one agent: key bound? and is the cutoff already past? */
export async function getPqStatus(subject: Address): Promise<{
  bound: boolean;
  cutoffPassed: boolean;
  penaltyApplies: boolean;
}> {
  const client = getClient();
  const keyHash = (await client.readContract({
    address: TRANSKUROGATE_ADDRESS as Address,
    abi: transKuroGateAbi,
    functionName: "pqKeyHash",
    args: [subject],
  })) as unknown as `0x${string}`;
  const bound = keyHash !==
    "0x0000000000000000000000000000000000000000000000000000000000000000";
  const cutoffPassed = Date.now() / 1000 >= PQ_CUTOFF;
  return { bound, cutoffPassed, penaltyApplies: cutoffPassed && !bound };
}

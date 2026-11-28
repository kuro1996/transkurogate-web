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

/** Predicted CREATE2 address (salt "TransKuroGate-v2", factory 0x4e59b44847b379578588920cA78FbF26c0B4956C) — NOT deployed yet. */
export const TRANSKUROGATE_PREDICTED_ADDRESS =
  "0x687f19f39d179630f87a8e5d85cf676b60bf5d84" as Address;

export const isDeployed = TRANSKUROGATE_ADDRESS !== "";

export const agentIdAbi = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
]);

export const attestGateAbi = parseAbi([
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
      abi: attestGateAbi,
      functionName: "scoreOf",
      args: [subject],
    }),
    client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: attestGateAbi,
      functionName: "isTrusted",
      args: [subject],
    }),
    client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: attestGateAbi,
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
        abi: attestGateAbi,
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
      abi: attestGateAbi,
      functionName: "attestationCountOfSkill",
      args: [agent, skillSlug],
    })) as unknown as bigint;
    out.push({ skillSlug, attestations: count });
  }
  return out;
}

/* ---- Safety Passport (v2) helpers ---- */

/** canTrust() reason codes: 0 OK, 1 SCORE_TOO_LOW, 2 DORMANT_OR_DEAD,
 *  3 NO_GOVERNOR, 4 CAP_TOO_LOW, 5 PAUSED, 6 THREAT_LISTED (reserved). */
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
      abi: attestGateAbi,
      functionName: "safetyBreakdownOf",
      args: [subject],
    }),
    client.readContract({
      address: TRANSKUROGATE_ADDRESS as Address,
      abi: attestGateAbi,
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
    abi: attestGateAbi,
    functionName: "canTrust",
    args: [subject, amountWei],
  })) as unknown as readonly [boolean, number, bigint];
  return { ok: r[0], reason: r[1], safetyScore: r[2] };
}

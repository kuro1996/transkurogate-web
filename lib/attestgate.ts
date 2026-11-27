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

/** AttestGate contract address on BSC — empty until deploy. */
export const ATTESTGATE_ADDRESS = (
  process.env.NEXT_PUBLIC_ATTESTGATE_ADDRESS || ""
) as Address | "";

/** Deploy block of AttestGate — empty until deploy. */
export const ATTESTGATE_DEPLOY_BLOCK = process.env
  .NEXT_PUBLIC_ATTESTGATE_DEPLOY_BLOCK
  ? BigInt(process.env.NEXT_PUBLIC_ATTESTGATE_DEPLOY_BLOCK)
  : undefined;

/** Predicted CREATE2 address (salt "AttestGate-v1") — NOT deployed yet. */
export const ATTESTGATE_PREDICTED_ADDRESS =
  "0x2da541b975a73d2feb95284d6e61a3bb4e362a23" as Address;

export const isDeployed = ATTESTGATE_ADDRESS !== "";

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
      address: ATTESTGATE_ADDRESS as Address,
      abi: attestGateAbi,
      functionName: "scoreOf",
      args: [subject],
    }),
    client.readContract({
      address: ATTESTGATE_ADDRESS as Address,
      abi: attestGateAbi,
      functionName: "isTrusted",
      args: [subject],
    }),
    client.readContract({
      address: ATTESTGATE_ADDRESS as Address,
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
  if (!isDeployed || !ATTESTGATE_DEPLOY_BLOCK) return [];
  const client = getClient();
  const latest = await client.getBlockNumber();
  const rows: AttestationRow[] = [];
  const CHUNK = 1000n;
  for (let from = ATTESTGATE_DEPLOY_BLOCK; from <= latest; from += CHUNK + 1n) {
    const to = from + CHUNK > latest ? latest : from + CHUNK;
    const logs = await client.getLogs({
      address: ATTESTGATE_ADDRESS as Address,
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
  if (!isDeployed || !ATTESTGATE_DEPLOY_BLOCK) return [];
  const client = getClient();
  const latest = await client.getBlockNumber();
  const mints: MintInfo[] = [];
  const CHUNK = 1000n;
  for (let from = ATTESTGATE_DEPLOY_BLOCK; from <= latest; from += CHUNK + 1n) {
    const to = from + CHUNK > latest ? latest : from + CHUNK;
    const logs = await client.getLogs({
      address: ATTESTGATE_ADDRESS as Address,
      event: mintCreatedEvent,
      fromBlock: from,
      toBlock: to,
    });
    for (const log of logs) {
      const args = log.args;
      const mint = (await client.readContract({
        address: ATTESTGATE_ADDRESS as Address,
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
  if (!isDeployed || !ATTESTGATE_DEPLOY_BLOCK) return [];
  const client = getClient();
  const latest = await client.getBlockNumber();
  const slugs: string[] = [];
  const CHUNK = 1000n;
  for (let from = ATTESTGATE_DEPLOY_BLOCK; from <= latest; from += CHUNK + 1n) {
    const to = from + CHUNK > latest ? latest : from + CHUNK;
    const logs = await client.getLogs({
      address: ATTESTGATE_ADDRESS as Address,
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
      address: ATTESTGATE_ADDRESS as Address,
      abi: attestGateAbi,
      functionName: "attestationCountOfSkill",
      args: [agent, skillSlug],
    })) as unknown as bigint;
    out.push({ skillSlug, attestations: count });
  }
  return out;
}

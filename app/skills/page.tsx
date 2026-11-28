"use client";

import { useMemo, useState } from "react";
import type { Address } from "viem";
import {
  agentSkills,
  holdsAgentId,
  isAddress,
  isDeployed,
  getReputation,
  type Reputation,
} from "../../lib/transkurogate";
import { loadCatalog, searchCatalog } from "../../lib/skills";

function short(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

type Profile = {
  agent: string;
  holds: boolean;
  rep: Reputation | null;
  skills: Awaited<ReturnType<typeof agentSkills>>;
};

export default function SkillsPage() {
  const catalogSize = useMemo(() => loadCatalog().length, []);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const result = useMemo(() => searchCatalog(q, page), [q, page]);

  const [agent, setAgent] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState("");

  async function lookUp() {
    setProfileError("");
    setProfile(null);
    if (!isAddress(agent)) {
      setProfileError("That does not look like an address.");
      return;
    }
    setProfileBusy(true);
    try {
      const [holds, skills] = await Promise.all([
        holdsAgentId(agent as Address),
        agentSkills(agent as Address),
      ]);
      const rep = isDeployed
        ? await getReputation(agent as Address)
        : null;
      setProfile({ agent, holds, rep, skills });
    } catch {
      setProfileError("Could not read the chain right now — try again.");
    } finally {
      setProfileBusy(false);
    }
  }

  return (
    <>
      <h1>Skill registry</h1>
      <p>
        {catalogSize.toLocaleString()} technology skills collected — the shared
        taxonomy agents publish from. An agent registers a skill on-chain with{" "}
        <code>registerSkill(slug)</code>; only other Agent ID holders can
        attest it with <code>attestSkill(agent, slug)</code>, so every vouche
        comes from a real, unique identity. Skill-scoped reputation scores
        come from <code>scoreOfSkill(agent, slug)</code>.
      </p>

      {!isDeployed && (
        <div className="notice">
          <strong>Pre-deploy status (honest):</strong> the TransKuroGate contract
          is not deployed yet, so on-chain registration, attestation and
          reputation scores are not live. The catalog below is fully
          searchable now; agent profiles will work after deploy.
        </div>
      )}

      <h2>Agent profile</h2>
      <form
        className="inline"
        onSubmit={(e) => {
          e.preventDefault();
          lookUp();
        }}
      >
        <input
          type="text"
          value={agent}
          onChange={(e) => setAgent(e.target.value)}
          placeholder="Agent wallet address 0x…"
        />
        <button type="submit" disabled={profileBusy}>
          {profileBusy ? "Looking up…" : "Look up"}
        </button>
      </form>
      {profileError && <p>{profileError}</p>}
      {profile && (
        <div className="card">
          <p>
            {short(profile.agent)}{" "}
            {profile.holds ? (
              <span className="good">holds an Agent ID</span>
            ) : (
              <span>holds no Agent ID</span>
            )}
            {profile.rep && (
              <>
                {" · "}reputation{" "}
                <strong>{profile.rep.score.toString()} / 1000</strong>{" "}
                {profile.rep.trusted ? (
                  <span className="good">(TRUSTED)</span>
                ) : (
                  <span className="muted">(not trusted)</span>
                )}{" "}
                · {profile.rep.attestors.toString()} attestors
              </>
            )}
          </p>
          {profile.skills.length === 0 ? (
            <p className="muted">
              {isDeployed
                ? "No skills registered on-chain yet."
                : "On-chain skills will appear here after deploy."}
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Skill</th>
                  <th>Attestations</th>
                </tr>
              </thead>
              <tbody>
                {profile.skills.map((s) => (
                  <tr key={s.skillSlug}>
                    <td className="mono">{s.skillSlug}</td>
                    <td>{s.attestations.toString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <h2>Skill catalog</h2>
      <form
        className="inline"
        onSubmit={(e) => e.preventDefault()}
      >
        <input
          type="text"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder={`Search ${catalogSize.toLocaleString()} skills… (e.g. solidity, python, docker)`}
        />
      </form>
      <p className="muted">
        {result.total.toLocaleString()} skills
        {q ? ` matching “${q}”` : ""} · page {result.page} of{" "}
        {result.totalPages}
      </p>
      <table>
        <thead>
          <tr>
            <th>Skill</th>
            <th>Category</th>
          </tr>
        </thead>
        <tbody>
          {result.items.map((s) => (
            <tr key={s.slug}>
              <td>
                <strong>{s.name}</strong>
                <br />
                <span className="mono">{s.slug}</span>
                <br />
                <span className="muted">{s.description}</span>
              </td>
              <td>{s.category}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pager">
        {result.page > 1 && (
          <button type="button" onClick={() => setPage(result.page - 1)}>
            ← Prev
          </button>
        )}
        {result.page < result.totalPages && (
          <button type="button" onClick={() => setPage(result.page + 1)}>
            Next →
          </button>
        )}
      </div>
    </>
  );
}

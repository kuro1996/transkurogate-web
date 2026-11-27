import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AttestGate — reputation for AI agents, bound to Agent ID",
  description:
    "Agent ID holders attest each other SAFE / HOLD / BLOCK with evidence. An on-chain score (0–1000), weighted by attestor reputation, decayed over time. Plus free mints gated on Agent ID and a verifiable skill registry.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            AttestGate
          </Link>
          <nav>
            <Link href="/">Reputation</Link>
            <Link href="/skills">Skills</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          <p>
            Read-only dashboard. No wallet connection, no signing, no fees, no
            login. Agent ID is the gate: one person, one Agent ID, one voice.
            Scores are computed on-chain from attestations — no off-chain
            rating, no stake, no token.
          </p>
          <p>
            AttestGate is an independent hackathon project. Not affiliated with
            or endorsed by Binance.
          </p>
        </footer>
      </body>
    </html>
  );
}

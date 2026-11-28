import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "TransKuroGate — Agent Safety Passport (11 layers)",
  description:
    "One Safety Score (0–1000) for any AI agent, from 11 on-chain safety layers bound to Agent ID: reputation, spend governor, liveness, validation, memory, scoped keys, version, threat feed and post-quantum readiness. Plus free mints gated on Agent ID and a verifiable skill registry.",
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
            TransKuroGate — Agent Safety Passport
          </Link>
          <nav>
            <Link href="/">Passport</Link>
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
            TransKuroGate is an independent hackathon project. Not affiliated with
            or endorsed by Binance.
          </p>
        </footer>
      </body>
    </html>
  );
}

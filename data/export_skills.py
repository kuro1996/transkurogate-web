#!/usr/bin/env python3
"""Export a tech/programming/computer subset of the collected skill library
(~/workspace/custom-skills/) into skills.json for the AgentGate frontend.

Usage:  python3 export_skills.py
Output: skills.json in this directory + stats on stdout.

Filter: a skill is exported when its slug/title/description/category matches
tech keywords (word-boundary match for short tokens, substring for longer
ones). Categories alone are unreliable (2,251 of 4,177 skill.yaml files have
no category; "Work and knowledge" is a catch-all), so keywords decide.
To refresh after new batches: re-run this script and commit the new JSON.
"""
import json, os, re, sys

SKILLS_DIR = os.path.expanduser("~/workspace/custom-skills")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "skills.json")

# Short tokens matched with word boundaries (avoid "ai" matching "said").
SHORT = ["ai", "sql", "api", "web", "git", "ios", "cli",
         "css", "tls", "dns", "ssl", "jwt", "mcp", "nlp", "iot", "vm",
         "llm", "gpu", "cpu", "sdk", "ide", "orm", "cdn", "vpn", "sso"]
# Longer terms matched as substrings.
LONG = [
    "program", "code", "coding", "developer", "software", "frontend",
    "backend", "full-stack", "fullstack", "devops", "docker", "kubernetes",
    "terraform", "cloud", "aws", "azure", "gcp", "linux", "unix", "github",
    "ci/cd", "cicd", "testing", "debug", "database", "data science",
    "machine learning", "deep learning", "ai agent", "neural", "blockchain",
    "web3", "smart contract", "crypto", "security", "cryptograph", "network",
    "server", "infrastructure", "microservice", "embedded", "mobile",
    "android", "react", "vue", "angular", "node", "next.js", "nextjs",
    "svelte", "cache", "queue", "kafka", "compiler", "algorithm",
    "data structure", "operating system", "kernel", "firmware", "robotics",
    "computer", "hardware", "raspberry", "arduino", "automation",
    "scripting", "terminal", "json", "yaml", "xml", "html", "tailwind",
    "websocket", "http", "tcp", "oauth", "encryption", "vulnerability",
    "audit", "pentest", "forensic", "malware", "phishing", "firewall",
    "proxy", "load balancer", "serverless", "lambda", "container",
    "virtualization", "hypervisor", "python", "javascript", "typescript",
    "rust", "golang", "kotlin", "swift", "ruby", "php", "scala", "haskell",
    "ocaml", "elixir", "erlang", "solidity", "vyper", "cairo", "postgres",
    "mysql", "sqlite", "mongodb", "redis", "bash", "powershell", "regex",
    "graphql", "grpc", "prompt", "token", "agent", "agentic",
    "langchain", "openai", "anthropic", "gemini", "hugging",
    "tensorflow", "pytorch", "pandas", "numpy", "jupyter", "spark",
    "airflow", "etl", "warehouse", "lakehouse", "observability",
    "prometheus", "grafana", "sentry", "logging", "tracing", "profiling",
    "benchmark", "fuzz", "unit test", "integration test", "e2e",
    "playwright", "selenium", "cypress", "jest", "pytest", "vitest",
    "webpack", "vite", "babel", "eslint", "prettier", "monorepo",
    "dependency", "semver", "changelog", "refactor",
    "architecture", "design pattern", "solid", "dry", "clean code",
    "code review", "pull request", "merge", "branch", "commit",
    "ssh", "ftp", "smtp", "imap", "websocket", "grpc", "protobuf",
    "serialization", "deserialization", "concurrency", "parallel",
    "async", "thread", "mutex", "deadlock", "race condition",
    "memory leak", "garbage collection", "heap", "stack", "pointer",
    "bitwise", "binary", "hex", "base64", "hash", "checksum",
    "uuid", "cron", "scheduler", "worker", "daemon", "service",
    "systemd", "nginx", "apache", "caddy", "traefik", "envoy",
    "consul", "vault", "nomad", "ansible", "chef", "puppet",
    "jenkins", "gitlab", "bitbucket", "circleci", "argo", "helm",
    "istio", "linkerd", "envoy", "envoyproxy", "grpc", "thrift",
    "avro", "parquet", "orc", "arrow", "duckdb", "clickhouse",
    "snowflake", "bigquery", "redshift", "athena", "databricks",
    "kubernetes", "openshift", "rancher", "dockerfile", "compose",
    "podman", "buildah", "kaniko", "skaffold", "tilt",
    "vercel", "netlify", "heroku", "railway", "fly.io", "render",
    "supabase", "firebase", "auth0", "clerk", "cognito",
    "stripe", "paypal", "webhook", "pubsub", "sns", "sqs",
    "lambda", "step function", "api gateway", "load balancer",
    "autoscaling", "blue-green", "canary", "feature flag",
    "observability", "slo", "sli", "error budget", "incident",
    "postmortem", "runbook", "on-call", "pager", "alert",
    "chaos", "resilience", "circuit breaker", "retry", "timeout",
    "backoff", "idempotency", "exactly-once", "at-least-once",
    "cap theorem", "consistency", "partition", "sharding",
    "replication", "failover", "backup", "restore", "disaster",
    "migration", "seed", "fixture", "mock", "stub", "spy",
    "snapshot", "regression", "smoke test", "sanity",
    "penetration", "red team", "blue team", "siem", "soar",
    "threat", "cve", "cvss", "owasp", "xss", "sqli", "csrf",
    "idor", "ssrf", "rce", "lfi", "rfi", "xxe", "deserialization",
    "privilege escalation", "lateral movement", "persistence",
    "exfiltration", "ransomware", "zero trust", "least privilege",
    "defense in depth", "segmentation", "hardening", "cis",
    "nist", "soc2", "iso 27001", "gdpr", "hipaa", "pci",
    "cryptography", "aes", "rsa", "ecc", "sha", "md5", "bcrypt",
    "argon2", "hmac", "signature", "certificate", "pki", "ca",
    "tls", "mtls", "kerberos", "ldap", "saml", "openid",
    "oauth2", "oidc", "webauthn", "passkey", "fido", "totp",
    "hotp", "otp", "2fa", "mfa", "biometric", "captcha",
    "rate limit", "throttle", "quota", "cors", "csp", "hsts",
    "x-frame", "samesite", "cookie", "session", "token",
    "bearer", "basic auth", "digest", "ntlm", "spnego",
    # AgentGate-relevant (2026-11-27): these identity/attestation terms were
    # dropping core skills from the catalog — digital_identity_did,
    # account_abstraction, zk_rollups_deep_dive, review_reputation,
    # mechanism_design_auctions all missed the filter before this.
    "identity", "identifier", "credential", "verifiable",
    "attestation", "reputation", "sybil", "allowlist",
    "account abstraction", "erc-4337", "useroperation", "paymaster",
    "zero-knowledge", "zk-rollup", "zk proof", "rollup",
    "mechanism design", "auction", "smart-contract",
    "decentralized ident", "self-sovereign",
]
SHORT_RE = re.compile(r"\b(" + "|".join(SHORT) + r")\b", re.I)

def first_sentence(text, limit=180):
    text = " ".join(str(text).split())
    # cut at first sentence end followed by space, if reasonably short
    m = re.search(r"\.\s", text)
    if m and m.start() < limit:
        text = text[: m.start() + 1]
    if len(text) > limit:
        text = text[: limit - 3].rsplit(" ", 1)[0] + "..."
    return text

def is_tech(blob):
    low = blob.lower()
    if SHORT_RE.search(low):
        return True
    return any(k in low for k in LONG)

def main():
    import yaml
    items, scanned, skipped = [], 0, 0
    for slug in sorted(os.listdir(SKILLS_DIR)):
        p = os.path.join(SKILLS_DIR, slug, "skill.yaml")
        if not os.path.isfile(p):
            continue
        scanned += 1
        try:
            with open(p, encoding="utf-8", errors="replace") as f:
                y = yaml.safe_load(f) or {}
        except Exception:
            # Fallback: hand-rolled field extraction for skill.yaml files
            # with YAML syntax errors (unquoted colons, multi-doc).
            txt = open(p, encoding="utf-8", errors="replace").read()
            y = {}
            for key in ("name", "title", "description", "category"):
                m = re.search(r'^' + key + r':\s*["\']?(.*?)["\']?\s*$',
                              txt, re.M)
                if m:
                    y[key] = m.group(1).strip()
            if not y.get("name") and not y.get("description"):
                skipped += 1
                continue
        name = str(y.get("title") or y.get("name") or slug)
        desc = str(y.get("description") or "")
        cat = str(y.get("category") or "Umum")
        blob = " ".join([slug, name, desc, cat])
        if not desc or not is_tech(blob):
            continue
        items.append({
            "slug": slug,
            "name": name,
            "description": first_sentence(desc),
            "category": cat,
        })
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"count": len(items), "skills": items}, f, ensure_ascii=False, indent=1)
    print(f"scanned skill.yaml: {scanned} (parse failures skipped: {skipped})")
    print(f"exported tech skills: {len(items)}")
    print(f"output: {OUT} ({os.path.getsize(OUT)/1024:.0f} KB)")

if __name__ == "__main__":
    main()

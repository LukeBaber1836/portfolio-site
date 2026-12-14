import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTPayload, type JWTVerifyGetKey } from "jose";
import { beforeAll, describe, expect, it } from "vitest";

import {
  bearerToken,
  GITHUB_OIDC_ISSUER,
  PROJECT_UPDATES_AUDIENCE,
  siteHostname,
  verifyGithubOidcToken,
} from "./verify";

const REPO = "example-owner/example-site";
const allowlist = { [REPO]: "example.com" };

let keySet: JWTVerifyGetKey;
let privateKey: CryptoKey;
let otherPrivateKey: CryptoKey;

beforeAll(async () => {
  const pair = await generateKeyPair("RS256");
  privateKey = pair.privateKey;
  const jwk = { ...(await exportJWK(pair.publicKey)), kid: "test-key", alg: "RS256" };
  keySet = createLocalJWKSet({ keys: [jwk] });
  otherPrivateKey = (await generateKeyPair("RS256")).privateKey;
});

const goodClaims = (): JWTPayload => ({
  repository: REPO,
  ref: "refs/heads/main",
  event_name: "push",
  workflow_ref: `${REPO}/.github/workflows/client-update.yml@refs/heads/main`,
  sha: "abc123",
  run_id: "42",
});

async function sign(
  claims: JWTPayload,
  opts: { key?: CryptoKey; iss?: string; aud?: string | string[]; exp?: string | number; kid?: string } = {},
) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "RS256", kid: opts.kid ?? "test-key" })
    .setIssuer(opts.iss ?? GITHUB_OIDC_ISSUER)
    .setAudience(opts.aud ?? PROJECT_UPDATES_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(opts.exp ?? "5m")
    .sign(opts.key ?? privateKey);
}

const verify = (token: string | null) => verifyGithubOidcToken(token, { keySet, allowlist });

describe("verifyGithubOidcToken", () => {
  it("accepts a valid token from the allowlisted repo's workflow on main", async () => {
    const result = await verify(await sign(goodClaims()));
    expect(result).toMatchObject({ ok: true, repository: REPO, domain: "example.com" });
  });

  it("401s a missing token", async () => {
    expect(await verify(null)).toMatchObject({ ok: false, status: 401 });
  });

  it("401s garbage", async () => {
    expect(await verify("not-a-jwt")).toMatchObject({ ok: false, status: 401 });
  });

  it("401s a token signed by another key", async () => {
    expect(await verify(await sign(goodClaims(), { key: otherPrivateKey }))).toMatchObject({ ok: false, status: 401 });
  });

  it("401s a tampered payload", async () => {
    const [h, , s] = (await sign(goodClaims())).split(".");
    const payload = Buffer.from(JSON.stringify({ ...goodClaims(), repository: "someone/else" })).toString("base64url");
    expect(await verify(`${h}.${payload}.${s}`)).toMatchObject({ ok: false, status: 401 });
  });

  it("401s an unsigned (alg none) token", async () => {
    const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const token = `${enc({ alg: "none" })}.${enc({ ...goodClaims(), iss: GITHUB_OIDC_ISSUER, aud: PROJECT_UPDATES_AUDIENCE, iat: now, exp: now + 300 })}.`;
    expect(await verify(token)).toMatchObject({ ok: false, status: 401 });
  });

  it("401s the wrong issuer", async () => {
    expect(await verify(await sign(goodClaims(), { iss: "https://example.com" }))).toMatchObject({ ok: false, status: 401 });
  });

  it("401s the wrong audience", async () => {
    expect(await verify(await sign(goodClaims(), { aud: "https://example.com/api" }))).toMatchObject({ ok: false, status: 401 });
  });

  it("401s an audience array, even one containing ours", async () => {
    const token = await sign(goodClaims(), { aud: [PROJECT_UPDATES_AUDIENCE, "https://example.com"] });
    expect(await verify(token)).toMatchObject({ ok: false, status: 401 });
  });

  it("401s an expired token", async () => {
    const past = Math.floor(Date.now() / 1000) - 600;
    expect(await verify(await sign(goodClaims(), { exp: past }))).toMatchObject({ ok: false, status: 401 });
  });

  it("401s a token without exp", async () => {
    const token = await new SignJWT(goodClaims())
      .setProtectedHeader({ alg: "RS256", kid: "test-key" })
      .setIssuer(GITHUB_OIDC_ISSUER)
      .setAudience(PROJECT_UPDATES_AUDIENCE)
      .setIssuedAt()
      .sign(privateKey);
    expect(await verify(token)).toMatchObject({ ok: false, status: 401 });
  });

  it("403s a repo that isn't allowlisted", async () => {
    const claims = { ...goodClaims(), repository: "someone/else", workflow_ref: "someone/else/.github/workflows/client-update.yml@refs/heads/main" };
    expect(await verify(await sign(claims))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s a repo whose name only differs in case", async () => {
    const claims = { ...goodClaims(), repository: REPO.toUpperCase() };
    expect(await verify(await sign(claims))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s inherited object keys used as a repository", async () => {
    expect(await verify(await sign({ ...goodClaims(), repository: "constructor" }))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s a missing repository claim", async () => {
    const { repository: _r, ...claims } = goodClaims();
    expect(await verify(await sign(claims))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s a branch other than main", async () => {
    const claims = { ...goodClaims(), ref: "refs/heads/main-evil", workflow_ref: `${REPO}/.github/workflows/client-update.yml@refs/heads/main-evil` };
    expect(await verify(await sign(claims))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s a tag ref", async () => {
    expect(await verify(await sign({ ...goodClaims(), ref: "refs/tags/main" }))).toMatchObject({ ok: false, status: 403 });
  });

  it.each(["workflow_dispatch", "pull_request", "pull_request_target", "schedule"])("403s a %s event", async (event_name) => {
    expect(await verify(await sign({ ...goodClaims(), event_name }))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s a different workflow file", async () => {
    const claims = { ...goodClaims(), workflow_ref: `${REPO}/.github/workflows/other.yml@refs/heads/main` };
    expect(await verify(await sign(claims))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s the workflow from another repo (reusable workflow caller mismatch)", async () => {
    const claims = { ...goodClaims(), workflow_ref: `someone/else/.github/workflows/client-update.yml@refs/heads/main` };
    expect(await verify(await sign(claims))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s the workflow file pinned to another branch", async () => {
    const claims = { ...goodClaims(), workflow_ref: `${REPO}/.github/workflows/client-update.yml@refs/heads/dev` };
    expect(await verify(await sign(claims))).toMatchObject({ ok: false, status: 403 });
  });

  it("403s a missing workflow_ref", async () => {
    const { workflow_ref: _w, ...claims } = goodClaims();
    expect(await verify(await sign(claims))).toMatchObject({ ok: false, status: 403 });
  });
});

describe("bearerToken", () => {
  it("extracts the token", () => {
    expect(bearerToken("Bearer abc.def.ghi")).toBe("abc.def.ghi");
    expect(bearerToken("bearer abc")).toBe("abc");
  });
  it("rejects anything else", () => {
    expect(bearerToken(null)).toBeNull();
    expect(bearerToken("")).toBeNull();
    expect(bearerToken("Basic abc")).toBeNull();
    expect(bearerToken("Bearer")).toBeNull();
    expect(bearerToken("Bearer a b")).toBeNull();
  });
});

describe("siteHostname", () => {
  it("normalises stored production URLs", () => {
    expect(siteHostname("https://www.example.com/")).toBe("example.com");
    expect(siteHostname("http://Example.com/about")).toBe("example.com");
    expect(siteHostname("www.example.com")).toBe("example.com");
    expect(siteHostname("example.com")).toBe("example.com");
  });
  it("keeps other subdomains distinct", () => {
    expect(siteHostname("https://staging.example.com")).toBe("staging.example.com");
  });
  it("returns null for empty or unparsable values", () => {
    expect(siteHostname(null)).toBeNull();
    expect(siteHostname("  ")).toBeNull();
    expect(siteHostname("http://")).toBeNull();
  });
});

// Verifies GitHub Actions OIDC tokens for POST /api/project-updates.
// Free of `server-only`, env and the database so it can be unit tested with a local key set.

import { createRemoteJWKSet, errors, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from "jose";

export const GITHUB_OIDC_ISSUER = "https://token.actions.githubusercontent.com";
export const GITHUB_OIDC_JWKS_URL = `${GITHUB_OIDC_ISSUER}/.well-known/jwks`;
export const PROJECT_UPDATES_AUDIENCE = "https://www.lukebaber.com/api/project-updates";

/** The only workflow allowed to post, and only from a push to main. */
export const UPDATE_WORKFLOW_PATH = ".github/workflows/client-update.yml";
export const UPDATE_REF = "refs/heads/main";
export const UPDATE_EVENT = "push";

/** GitHub repository (owner/name) → the production domain of the project it posts to. */
export const REPO_DOMAINS: Readonly<Record<string, string>> = {
  "LukeBaber1836/sakens-pressure-wash-website": "sakenpressurewash.com",
};

// Module-level so jose's JWKS cache (and cooldown) survives across requests on a warm instance.
let githubKeySet: JWTVerifyGetKey | undefined;
function defaultKeySet(): JWTVerifyGetKey {
  githubKeySet ??= createRemoteJWKSet(new URL(GITHUB_OIDC_JWKS_URL));
  return githubKeySet;
}

export type GithubOidcResult =
  | { ok: true; repository: string; domain: string; claims: GithubOidcClaims }
  | { ok: false; status: 401 | 403; error: string };

export type GithubOidcClaims = JWTPayload & {
  repository?: unknown;
  ref?: unknown;
  event_name?: unknown;
  workflow_ref?: unknown;
  sha?: unknown;
  run_id?: unknown;
};

export type VerifyOptions = {
  /** Injectable for tests; defaults to GitHub's published JWKS. */
  keySet?: JWTVerifyGetKey;
  /** Repo → domain allowlist; injectable for tests. */
  allowlist?: Readonly<Record<string, string>>;
  /** Clock override for tests. */
  currentDate?: Date;
};

/** Pulls the token out of an `Authorization: Bearer <token>` header. */
export function bearerToken(header: string | null): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header);
  return match ? match[1]! : null;
}

export async function verifyGithubOidcToken(token: string | null, opts: VerifyOptions = {}): Promise<GithubOidcResult> {
  if (!token) return { ok: false, status: 401, error: "Missing bearer token." };

  let claims: GithubOidcClaims;
  try {
    const { payload } = await jwtVerify(token, opts.keySet ?? defaultKeySet(), {
      issuer: GITHUB_OIDC_ISSUER,
      audience: PROJECT_UPDATES_AUDIENCE,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat"],
      clockTolerance: 30,
      currentDate: opts.currentDate,
    });
    claims = payload as GithubOidcClaims;
  } catch (err) {
    // Network/JWKS fetch failures are not the caller's fault, but still fail closed.
    const reason = err instanceof errors.JOSEError ? err.code : "ERR_UNKNOWN";
    return { ok: false, status: 401, error: `Invalid token (${reason}).` };
  }

  // jose accepts an `aud` array that merely contains the audience; require exactly ours.
  if (claims.aud !== PROJECT_UPDATES_AUDIENCE) {
    return { ok: false, status: 401, error: "Invalid token (audience)." };
  }

  const allowlist = opts.allowlist ?? REPO_DOMAINS;
  const repository = claims.repository;
  if (typeof repository !== "string" || !Object.hasOwn(allowlist, repository)) {
    return { ok: false, status: 403, error: "Repository is not allowed to post updates." };
  }
  if (claims.ref !== UPDATE_REF) {
    return { ok: false, status: 403, error: `Updates can only be posted from ${UPDATE_REF}.` };
  }
  if (claims.event_name !== UPDATE_EVENT) {
    return { ok: false, status: 403, error: `Updates can only be posted from a ${UPDATE_EVENT} event.` };
  }
  const workflowPrefix = `${repository}/${UPDATE_WORKFLOW_PATH}@${UPDATE_REF}`;
  if (typeof claims.workflow_ref !== "string" || !claims.workflow_ref.startsWith(workflowPrefix)) {
    return { ok: false, status: 403, error: `Updates can only be posted by ${UPDATE_WORKFLOW_PATH} on main.` };
  }

  return { ok: true, repository, domain: allowlist[repository]!, claims };
}

/** Hostname of a stored URL, lowercased and without a leading "www."; null when it can't be parsed. */
export function siteHostname(url: string | null | undefined): string | null {
  const value = url?.trim();
  if (!value) return null;
  try {
    const parsed = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`);
    return parsed.hostname.toLowerCase().replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

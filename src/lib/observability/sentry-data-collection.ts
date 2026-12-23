/**
 * Privacy-safe Sentry data collection baseline. Sentry 11 collects many data
 * categories by default; disable the ones that can carry personal or secret data.
 * Do not add user identifiers, request bodies, headers or local variables without
 * a privacy review.
 */
export const privacySafeDataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  stackFrameVariables: false,
  databaseQueryData: false,
  queues: false,
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
};

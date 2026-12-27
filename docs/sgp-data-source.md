# LCU and SGP data sources

**LCU** is the local League Client HTTP and WebSocket API. It serves the connected client’s region
and handles its own backend connectivity. **SGP** (Service Gateway Proxy) lets Akari call the
backend directly. It can expose data the client reshapes or omits. Its endpoints are undocumented
and can change independently of LCU.

## Choosing a source

Check the feature’s current callers and the [endpoint helper](../src/shared/http-api-axios-helper/sgp/).
Use LCU for local client state. For SGP, establish which endpoint supports the requested data and
region. Keep source selection and fallback specific to the feature. A local LCU result cannot
substitute for a query targeting a different region.

## SGP request boundaries

- **Server.** [getSgpServerId](../src/shared/utils/sgp.ts) maps the client region and platform to
  a League Servers configuration key. Only pass `__sgpServerId` when deliberately targeting a server.
  The [HTTP controller](../src/main/shards/sgp/http-client-controller.ts) resolves the configured
  host and path parameter. A missing entry or base URL means the route is unavailable. Never
  construct a URL from the server ID.
- **Authentication.** [SgpState](../src/main/shards/sgp/state.ts) requires both league session and
  entitlements tokens from LCU for `isTokenReady`. Preserve each endpoint’s token type. The
  controller uses the `matchHistory` base URL for entitlements and `common` for other requests.
  Token readiness alone says nothing about endpoint access.
- **Region.** Some Tencent endpoints accept tokens across sub-servers. Others enforce the issuing
  region, as most non-Tencent endpoints do. Verify support per endpoint. Shared hosts, similar
  paths and legacy interoperability lists are insufficient evidence.
- **Network.** Akari’s direct requests may bypass a VPN or accelerator used by the League Client.
  Distinguish transport failures, missing configuration, authorization failures and missing
  player data. A working LCU connection establishes only local connectivity.

// ── Geo Protocol endpoint + space constants (single source of truth) ───────────
//
// Centralised so the GraphQL endpoint cannot drift across the 5 call sites that
// query Geo directly from the browser (DrugInformationPage, LandingPage,
// Methodology, ManufacturerTable, ingredients).
//
// The endpoint is overridable via VITE_GEO_GRAPHQL_URL (Vite env var) for
// staging/local testing; the default is the Geo v0.20.0 testnet API origin,
// which is what @geoprotocol/geo-sdk GeoTestnetConfig.apiOrigin resolves to.
//
// CORS: the endpoint returns `access-control-allow-origin: *` on OPTIONS
// preflight (HTTP 204) and POST (HTTP 200), so direct browser queries work.

/** Geo Testnet GraphQL endpoint (v0.20.0). Canonical source: geo-sdk GeoTestnetConfig.apiOrigin. */
export const GEO_GRAPHQL_URL: string =
  import.meta.env.VITE_GEO_GRAPHQL_URL ||
  'https://testnet-api-v2.geobrowser.io/graphql';

/** Pharma DAO space ID on Geo Testnet (unchanged across the v0.20.0 migration). */
export const SPACE_ID = 'e8173628fb65f0957475a58933040614';

// ── Space-specific type / property UUIDs (unchanged across v0.20.0) ───────────
export const NDC_TYPE_ID  = '285d054d3b524cd2bce119f2d796b259';
export const DIN_TYPE_ID  = 'd3562354d6d044d298d2eac2f4db91ff';
export const US_LABELER   = 'a1ddd4b931e743aa8a4bf3ae90dd89b5';
export const CA_LABELER   = '6bcb4ebd7d334048be2750800b27cb14';
export const NDC11_PROP   = '1d9b05ec0ad24423a71257f9ad2e5a26';

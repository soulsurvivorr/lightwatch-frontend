// ============================================================
//  CONFIG.JS — single source of truth for the backend base URL.
// ============================================================

// Production backend URL - used by all platforms (Web & Android)
const API_URL = "https://lightwatch-backend-lightwatch-backend.up.railway.app";

// Expose the configured backend URL on window as a compatibility shim
// for older scripts that still read window.API_URL directly.
window.API_URL = API_URL;

// CARTO basemap key for the heat map's tiles (views/map-heat-home.js).
// Same key the mobile app uses. A browser key is visible to anyone who
// loads the site, so it must be restricted to LightWatch's domains and
// app IDs in the CARTO dashboard.
const CARTO_API_KEY = "cb1_3zd9_1_492f86e69114200f4db65252";
window.LW_CARTO_API_KEY = CARTO_API_KEY;

console.log("[Config] API_URL set to:", API_URL);

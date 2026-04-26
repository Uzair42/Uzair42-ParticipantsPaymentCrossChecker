/**
 * Gathers detailed device, browser, and network information.
 */
export async function gatherDeviceData() {
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  
  // IP data will be resolved on the backend to avoid CORS issues
  let ipData = null;

  const os = navigator.userAgent.includes("Windows") ? "Windows"
    : navigator.userAgent.includes("Mac") ? "MacOS"
    : navigator.userAgent.includes("Android") ? "Android"
    : navigator.userAgent.includes("iPhone") || navigator.userAgent.includes("iPad") ? "iOS"
    : navigator.userAgent.includes("Linux") ? "Linux" : "Other";

  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    os,
    browser: navigator.appName,
    browserVersion: navigator.appVersion,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    colorDepth: window.screen.colorDepth,
    devicePixelRatio: window.devicePixelRatio,
    languages: Array.from(navigator.languages || [navigator.language]),
    hardwareCores: navigator.hardwareConcurrency,
    memoryGB: (navigator as any).deviceMemory,
    maxTouchPoints: navigator.maxTouchPoints,
    cookiesEnabled: navigator.cookieEnabled,
    doNotTrack: navigator.doNotTrack || "unspecified",
    referrer: document.referrer || "direct",
    network: conn ? `${conn.effectiveType || "unknown"} (${conn.downlink || 0} Mbps)` : "unknown",
    connectionType: conn?.type || "unknown",
    connectionEffectiveType: conn?.effectiveType || "unknown",
    connectionDownlink: conn?.downlink,
  };
}

/**
 * Generates or retrieves a persistent session ID for anonymous visitor tracking.
 */
export function getVisitorSessionId() {
  let sessionId = localStorage.getItem("visitor_session_id");
  if (!sessionId) {
    sessionId = 'v-' + Math.random().toString(36).substring(2, 11) + '-' + Date.now().toString(36);
    localStorage.setItem("visitor_session_id", sessionId);
  }
  return sessionId;
}

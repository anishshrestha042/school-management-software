import type { CapacitorConfig } from "@capacitor/cli";

/**
 * ShikshaHub Capacitor Configuration (Android & iOS)
 *
 * Because ShikshaHub is a full-stack Next.js App Router app with PostgreSQL API routes,
 * the native shells load the deployed HTTPS ShikshaHub web app so 100% of API routes,
 * database records, authentication cookies, roles, and business logic stay identical
 * with zero duplicated code or dummy data.
 *
 * Set CAPACITOR_SERVER_URL in your environment before `npx cap sync`:
 *   Production: CAPACITOR_SERVER_URL=https://app.shikshahub.np
 *   Local test: CAPACITOR_SERVER_URL=http://10.0.2.2:3000  (Android emulator)
 */
const serverUrl =
  process.env.CAPACITOR_SERVER_URL?.trim() || "https://app.shikshahub.np";

const isLocalHttp = serverUrl.startsWith("http://");

const config: CapacitorConfig = {
  appId: "np.shikshahub.app",
  appName: "ShikshaHub",
  webDir: "capacitor-shell",
  server: {
    url: serverUrl,
    errorPath: "index.html",
    cleartext: true,
    androidScheme: isLocalHttp ? "http" : "https",
    iosScheme: "capacitor",
    allowNavigation: [
      "*.shikshahub.np",
      "shikshahub.np",
      "*.vercel.app",
      "*.railway.app",
      "*.onrender.com",
      "192.168.*.*",
      "10.*.*.*",
      "172.16.*.*",
      "localhost",
      "checkout.stripe.com",
      "*.stripe.com",
      "*.esewa.com.np",
      "*.khalti.com",
    ],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: "#1E3A5F",
      androidScaleType: "CENTER_CROP",
      showSpinner: true,
      spinnerColor: "#F59E0B",
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#1E3A5F",
      overlaysWebView: false,
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
    Keyboard: {
      resize: "body",
      resizeOnFullScreen: true,
    },
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    contentInset: "automatic",
    allowsLinkPreview: true,
    scrollEnabled: true,
  },
};

export default config;

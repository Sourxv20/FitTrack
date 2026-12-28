import "dotenv/config";
const hosted = process.env.RENDER === "true";
const production = process.env.NODE_ENV === "production" || hosted;
const liveSite = "https://fittrack-pied-five.vercel.app";
const liveApi = process.env.RENDER_EXTERNAL_HOSTNAME === "fittrack-backend-lqa6.onrender.com";
const origin = liveApi ? liveSite : process.env.CLIENT_URL;
if (production && (!origin?.startsWith("https://") || !process.env.DATABASE_URL))
  throw new Error("Set an HTTPS client origin and DATABASE_URL.");
const mail = Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
const codes = !production || (mail && (process.env.OTP_SECRET?.length ?? 0) >= 32);
if (!codes) console.warn("Email verification disabled until mail delivery and OTP_SECRET are configured.");
export const env = {
  production,
  hosted,
  codes,
  mail,
  PORT: Number(process.env.PORT || 5000),
  CLIENT_URL: new URL(origin || "http://localhost:5173").origin,
};

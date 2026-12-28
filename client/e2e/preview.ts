import { preview } from "vite";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
export default async function launch() {
  const dbTest = process.env.FT_TEST_DATABASE === "1";
  let cleanup = async () => {};
  const proxy: Record<string, string> = {};
  if (dbTest) {
    if (!/^postgresql:\/\/[^/]*@(127\.0\.0\.1|localhost):\d+\//.test(process.env.DATABASE_URL || ""))
      throw new Error("Local test database required");
    process.env.NODE_ENV = "test";
    process.env.RESEND_API_KEY = "";
    process.env.MAIL_FROM = "";
    const load = createRequire(process.cwd() + "/../server/package.json");
    const { default: api } = load("./dist/index.js");
    const { prisma } = load("./dist/config/prisma.js");
    const password = randomUUID();
    const email = randomUUID() + "@example.org";
    const user = await prisma.user.create({
      data: { name: "Test Athlete", email, passwordHash: await load("bcryptjs").hash(password, 10) },
    });
    process.env.FT_E2E_EMAIL = email;
    process.env.FT_E2E_PASSWORD = password;
    const server = api.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    proxy["/api"] = "http://127.0.0.1:" + server.address().port;
    cleanup = async () => {
      server.close();
      await prisma.user.delete({ where: { id: user.id } });
      await prisma.$disconnect();
    };
  }
  const app = await preview({ preview: { port: 4190, host: "localhost", strictPort: true, proxy } });
  return async () => {
    await app.close();
    await cleanup();
  };
}

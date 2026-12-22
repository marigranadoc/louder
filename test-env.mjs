// Nunca herdar credenciais ou banco operacional em testes.
for (const name of [
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "MAIL_FROM",
  "SMTP_URL",
  "SUPPORT_EMAIL",
  "LOUDER_DATABASE_URL",
  "PUBLIC_URL",
  "LOUDER_TEST_URL",
])
  delete process.env[name];
if (process.env.LOUDER_TEST_DATABASE_URL) {
  const target = new URL(process.env.LOUDER_TEST_DATABASE_URL);
  if (!["localhost", "127.0.0.1"].includes(target.hostname))
    throw Error("Use um PostgreSQL local descartável nos testes.");
  process.env.LOUDER_DATABASE_URL = target.href;
}

process.env.LOUDER_TEST_DEMO="1";

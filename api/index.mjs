export default async function handler(req, res) {
  if (
    !process.env.LOUDER_DATABASE_URL ||
    !process.env.SUPABASE_URL ||
    !process.env.SUPABASE_PUBLISHABLE_KEY
  ) {
    res.setHeader("Cache-Control", "no-store");
    if (req.url.split("?")[0] === "/api/state") {
      return res
        .status(200)
        .json({ guest: true, autoDemo: false, unavailable: true });
    }
    return res
      .status(503)
      .json({
        error: "O acesso está em configuração. Tente novamente em breve.",
      });
  }
  const { default: app } = await import("../server.mjs");
  return app(req, res);
}

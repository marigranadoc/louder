const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
if (Boolean(url) !== Boolean(key))
  throw Error("Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY juntas");
export const enabled = Boolean(url);
export async function authenticate(email, pin) {
  const failure = pin
    ? "Código inválido ou expirado."
    : "Não foi possível enviar o código. Aguarde um minuto e tente novamente.";
  if (pin && !/^\d{6,10}$/.test(pin)) throw Error(failure);
  const endpoint = new URL(pin ? "/auth/v1/verify" : "/auth/v1/otp", url);
  if (!pin && process.env.PUBLIC_URL?.startsWith("https://"))
    endpoint.searchParams.set("redirect_to", process.env.PUBLIC_URL);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(
      pin
        ? { email, token: String(pin), type: "email" }
        : { email, create_user: true },
    ),
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (response.status === 429) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(
      body.error_code === "over_email_send_rate_limit"
        ? "O limite de e-mails do Louder foi atingido. Tente novamente mais tarde."
        : "Muitas tentativas. Aguarde antes de tentar novamente.",
    );
    error.status = 429;
    throw error;
  }
  if (!response.ok) throw Error(failure);
  if (pin) {
    const result = await response.json();
    if (
      !result.access_token ||
      !result.user?.id ||
      result.user.email?.toLowerCase() !== email ||
      !result.user.email_confirmed_at
    )
      throw Error(failure);
  }
}

export async function verifyLink(token, email) {
  const fail =
    "Abra o link no navegador em que solicitou o acesso ou solicite outro.";
  if (typeof token !== "string" || !token || !enabled) throw Error(fail);
  const response = await fetch(new URL("/auth/v1/user", url), {
    headers: { apikey: key, Authorization: "Bearer " + token },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error(fail);
  const user = await response.json();
  if (
    !user.id ||
    !user.email_confirmed_at ||
    user.email?.toLowerCase() !== email
  )
    throw Error(fail);
}

import { verify } from "./model.mjs";

export const pixHints = {
  "Chave aleatória": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "E-mail": "nome@exemplo.com",
  Celular: "(11) 99999-9999",
  CPF: "000.000.000-00",
  CNPJ: "00.000.000/0000-00",
};

export function normalizePix(type, raw) {
  verify(
    typeof type === "string" &&
      Object.hasOwn(pixHints, type) &&
      typeof raw === "string" &&
      raw.length <= 100,
    "Confira o tipo e a chave Pix.",
  );
  let key = raw.trim();
  if (type === "E-mail") {
    verify(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key) && key.length <= 77,
      "Confira o e-mail da chave Pix.",
    );
    return key.toLowerCase();
  }
  if (type === "Chave aleatória") {
    verify(
      /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(key),
      "Cole a chave aleatória completa, incluindo os hífens.",
    );
    return key.toLowerCase();
  }
  if (type === "Celular") {
    verify(/^\+?[\d ()-]+$/.test(key), "Confira o número de celular.");
    key = key.replace(/\D/g, "");
    if (key.length === 13 && key.startsWith("55")) key = key.slice(2);
    verify(
      /^[1-9]\d9\d{8}$/.test(key),
      "Informe um celular brasileiro com DDD.",
    );
    return "+55" + key;
  }
  key = key.replace(/[.\s\/-]/g, "");
  verify(
    /^\d+$/.test(key) &&
      key.length === (type === "CPF" ? 11 : 14) &&
      !/^(\d)\1+$/.test(key),
    "Confira o documento da chave Pix.",
  );
  for (let n = key.length - 2; n < key.length; n++) {
    let sum = 0;
    for (let i = 0; i < n; i++)
      sum +=
        Number(key[i]) * (type === "CPF" ? n + 1 - i : 2 + ((n - 1 - i) % 8));
    const digit = 11 - (sum % 11);
    verify(
      Number(key[n]) === (digit >= 10 ? 0 : digit),
      "Confira os dígitos do documento.",
    );
  }
  return key;
}

export function pixRecipient(o, team, id) {
  const i = o.items.find((x) => x.id === id);
  verify(
    team &&
      i?.state === "Aceito" &&
      !i.received &&
      !o.blocked.includes(i.email) &&
      o.campaigns.some((c) => c.id === i.cid && c.state !== "Cancelada"),
    "Dados de recebimento indisponíveis para esta parceria.",
  );
  return i.email;
}

// Private account data stays out of profiles, contacts and agreement snapshots.
export function changePix(o, email, team, b) {
  verify(
    !team && email && (o.payouts?.[email]?.updated ?? null) === b.version,
    "Reabra os dados de recebimento antes de continuar.",
  );
  o.payouts ??= {};
  if (b.action === "remove") {
    verify(!!o.payouts[email] && b.confirm === true, "Confirme a remoção.");
    delete o.payouts[email];
    return null;
  }
  verify(
    b.action === "save" && b.confirm === true,
    "Confirme os dados do titular.",
  );
  const holder = typeof b.holder === "string" ? b.holder.trim() : "";
  verify(
    holder.length >= 2 && holder.length <= 100 && /\p{L}/u.test(holder),
    "Informe o nome do titular como aparece no banco.",
  );
  const key = normalizePix(b.type, b.key);
  return (o.payouts[email] = {
    type: b.type,
    key,
    holder,
    updated: Math.max(Date.now(), (b.version || 0) + 1),
  });
}

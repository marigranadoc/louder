import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePix, changePix, pixRecipient } from "./pix.mjs";
test("Pix normaliza as cinco opções e recusa formatos inválidos", () => {
  const random = "89c223dc-36ce-41df-ae59-60a1706bda91";
  for (const [type, raw, key] of [
    ["Chave aleatória", random.toUpperCase(), random],
    ["Celular", "+55 (11) 99999-9999", "+5511999999999"],
    ["E-mail", " TEST@EXAMPLE.TEST ", "test@example.test"],
    ["CPF", "123.456.789-09", "12345678909"],
    ["CNPJ", "12.345.678/0001-95", "12345678000195"],
  ]) {
    assert.equal(normalizePix(type, raw), key);
    assert.throws(() => normalizePix(type, "inválido"));
  }
  for (const [type, key] of [
    ["CPF", "12345678900"],
    ["CNPJ", "12345678000192"],
    ["CPF", "11111111111"],
    ["Outro", "teste"],
  ])
    assert.throws(() => normalizePix(type, key));
});
test("Só a equipe da parceria aceita pode consultar enquanto o recebimento estiver em aberto", () => {
  const item = {
    id: "job",
    cid: "track",
    email: "creator@example.test",
    state: "Aceito",
  };
  const o = {
    items: [item],
    campaigns: [{ id: item.cid, state: "Aberta" }],
    blocked: [],
  };
  const get = () => pixRecipient(o, true, item.id);
  assert.equal(get(), item.email);
  assert.throws(() => pixRecipient(o, false, item.id));
  assert.throws(() => pixRecipient(o, true, "outro"));
  for (const state of [
    "Convite",
    "Expirado",
    "Recusado",
    "Revogado",
    "Cancelado",
    "Suspenso",
  ]) {
    item.state = state;
    assert.throws(get);
  }
  item.state = "Aceito";
  o.blocked = [item.email];
  assert.throws(get);
  o.blocked = [];
  item.received = Date.now();
  assert.throws(get);
});
test("Salvar e remover Pix exigem confirmação e a versão atual do criador", () => {
  const o = {},
    email = "creator@example.test",
    b = {
      version: null,
      action: "save",
      confirm: true,
      holder: "Teste",
      type: "E-mail",
      key: email,
    };
  assert.throws(() => changePix(o, email, true, b));
  assert.throws(() => changePix(o, email, false, { ...b, confirm: false }));
  const pix = changePix(o, email, false, b);
  assert.throws(() => changePix(o, email, false, b));
  assert.throws(() =>
    changePix(o, email, false, { action: "remove", version: pix.updated }),
  );
  assert.equal(
    changePix(o, email, false, {
      action: "remove",
      confirm: true,
      version: pix.updated,
    }),
    null,
  );
  assert.equal(o.payouts[email], undefined);
});

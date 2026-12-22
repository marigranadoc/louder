import { test } from "node:test";
import assert from "node:assert/strict";
import { seed } from "./seed.mjs";
import { mutate } from "./campaigns.mjs";
function setup() {
  const o = seed(),
    c = o.campaigns[3];
  const save = (fields = {}, team = true) =>
    mutate(
      {
        team,
        s: { email: o.owner },
        o,
        body: {
          action: "editCampaign",
          id: c.id,
          revision: 0,
          goal: "Divulgar",
          rules: "Novo briefing",
          rights: "Uso atualizado",
          cancel: "A combinar",
          slots: 25,
          budget: 400000,
          duration: 18,
          preview: true,
          rounds: 3,
          tolerance: 1,
          ...fields,
        },
      },
      {},
    );
  return { o, c, save };
}
test("Preserva acordos, convites e ofertas individuais anteriores", async () => {
  const { o, c, save } = setup();
  const list = o.items.filter((i) => i.cid === c.id);
  const original = c.rules;
  list[0].agreement = { ...c, rules: "Acordo individual" };
  await save({ base: 1 });
  assert.equal(c.base, 25000);
  assert.equal(c.rules, "Novo briefing");
  assert.equal(list[0].agreement.rules, "Acordo individual");
  assert.equal(list[1].agreement.rules, original);
  assert.equal(list.find((i) => i.state === "Convite").offer.rules, original);
  await assert.rejects(save(), /Outra pessoa/);
  c.state = "Pausada";
  await save({ revision: 1, rules: "Outro briefing" });
  assert.equal(c.state, "Pausada");
  assert.equal(list[1].agreement.rules, original);
});
test("Restringe edição por papel e situação", async () => {
  const { c, save } = setup();
  await assert.rejects(save({}, false));
  for (const state of ["Encerrada", "Cancelada", "Em apuração", "Rascunho"]) {
    c.state = state;
    await assert.rejects(save());
  }
});
test("Protege vagas e orçamento reservados e exige dados válidos", async () => {
  const { c, save } = setup();
  const before = structuredClone(c);
  for (const values of [
    { slots: 1 },
    { budget: 25000 },
    { duration: 3601 },
    { rules: " " },
    { rounds: -1 },
  ]) {
    await assert.rejects(save(values));
    assert.deepEqual(c, before);
  }
});

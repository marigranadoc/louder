import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
  ignoreDefaultArgs: ["--hide-scrollbars"],
});
const p = await b.newPage({ viewport: { width: 1363, height: 936 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(5000);
mkdirSync("scratch/screens", { recursive: true });
async function shot(name) {
  await p.waitForTimeout(500);
  await p.screenshot({ path: "scratch/screens/" + name + ".png" });
}
const base = process.env.LOUDER_TEST_URL || "http://localhost:3000";
try {
  await p.goto(base + "/entrar");
  await p.waitForSelector(".authPanel");
  const authMeasurements = await p.evaluate(() =>
    [
      ".authPanel h2",
      ".authPanel .outline",
      ".authPanel input",
      ".authPanel .primary",
    ].map((selector) => {
      const el = document.querySelector(selector),
        style = getComputedStyle(el);
      return [
        el.offsetWidth,
        el.offsetHeight,
        style.fontSize,
        style.fontWeight,
        style.borderRadius,
        style.transitionDuration,
      ];
    }),
  );
  assert.deepEqual(authMeasurements, [
    [384, 32, "24px", "560", "0px", "0s"],
    [384, 56, "16px", "500", "10px", "0.15s"],
    [384, 56, "14px", "400", "14px", "0.15s"],
    [384, 56, "16px", "500", "10px", "0.15s"],
  ]);
  assert.equal(await p.evaluate(() => document.activeElement.name), "email");
  assert.equal(await p.locator(".authPanel .primary").isDisabled(), true);
  await shot("entrada");
  for (const width of [360, 1363]) {
    await p.setViewportSize({ width, height: width === 360 ? 800 : 936 });
    const logo = p.locator(".authPanel .logo");
    assert.equal(await logo.evaluate((el) => el.naturalWidth), 1328);
    if (width === 360) await shot("entrada-mobile");
  }
  await p.locator(".authPanel input").fill("teste@example.com");
  assert.equal(await p.locator(".authPanel .primary").isEnabled(), true);
  await p.getByText("Explorar como escritório").click();
  await p.waitForSelector(".spot");
  await shot("home");
  await p.setViewportSize({ width: 360, height: 800 });
  await p.waitForFunction(
    () =>
      document
        .querySelector("header .logo")
        .currentSrc.endsWith("/louder-icon.svg") &&
      document.querySelector("header .logo").naturalWidth > 0,
  );
  await shot("home-mobile");
  await p.setViewportSize({ width: 1363, height: 936 });
  await p.waitForFunction(
    () => document.querySelector("header .logo").naturalWidth === 1328,
  );
  let sizes = await p.evaluate(() =>
    [
      "aside",
      "header",
      ".dashboard>.stack",
      ".dashboard>.side",
      "h1",
      ".dashboard .stack section:nth-child(2) h2",
      "nav button",
      ".tabs button",
      ".primary",
    ].map((sel) => {
      let el = document.querySelector(sel),
        s = getComputedStyle(el);
      return [
        sel,
        el.offsetWidth,
        el.offsetHeight,
        s.fontSize,
        s.fontWeight,
        s.letterSpacing,
      ];
    }),
  );
  console.log(sizes);
  assert.deepEqual(
    sizes.slice(0, 4).map((a, j) => a[j === 1 ? 2 : 1]),
    [244, 57, 685, 352],
  );
  await p.locator("aside .collapseRail").click();
  await p.waitForFunction(
    () => document.querySelector("aside").offsetWidth === 64,
  );
  await p.locator("aside .collapseRail").click();
  await p.waitForFunction(
    () => document.querySelector("aside").offsetWidth === 244,
  );
  await p.locator(".support").click();
  await p.locator(".help input").fill("cachês");
  await p.locator(".help summary").click();
  await p.keyboard.press("Escape");
  await p.locator("aside .search").click();
  await shot("busca");
  assert.deepEqual(
    await p
      .locator(".palette")
      .evaluate((e) => [e.offsetWidth, e.offsetHeight]),
    [576, 352],
  );
  await p.locator(".query input").fill("agenda");
  await p.keyboard.press("Enter");
  await p.waitForURL("**/agenda");
  await p.keyboard.press("Control+k");
  await p.waitForSelector(".query");
  await p.keyboard.press("Escape");
  await p.goto(base + "/campanhas?view=browse");
  await p.waitForSelector(".gallery");
  await shot("grade");
  await p.locator(".moreOptions").click();
  await p.getByText("Apenas salvas").click();
  await p.locator(".moreOptions").click();
  await p.getByText("Todas as campanhas", { exact: true }).click();
  await p.waitForSelector(".tile");
  await p.getByText("Filtros", { exact: true }).click();
  await p.locator(".facets input").first().fill("horizonte");
  await p.locator(".tile").click();
  await p.waitForSelector(".hero");
  await p.locator(".back").click();
  await p.waitForSelector(".gallery");
  assert.equal(await p.locator(".tile").count(), 1);
  await p.waitForTimeout(250);
  assert.equal(
    await p.evaluate(() => document.activeElement.dataset.origin),
    "c2",
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  for (let [path, sel] of [
    ["/", ".spot"],
    ["/campanhas", ".gallery"],
    ["/campanhas?view=listen", ".listen"],
    ["/campanhas/c0", ".hero"],
    ["/agenda", ".agenda"],
    ["/entregas", ".entry"],
    ["/rede", ".entry"],
    ["/resultados", ".summary"],
    ["/caches", ".budget"],
    ["/sistema", ".spec"],
    ["/perfil", ".identity"],
    ["/configuracoes", ".preferences"],
    ["/campanhas?view=list", ".rows"],
  ]) {
    await p.goto(base + (path === "/" ? "/app" : path));

    await p.waitForSelector(sel);
    if (path === "/configuracoes" || path === "/perfil")
      await shot(path.slice(1));
    if (
      [
        "/resultados",
        "/caches",
        "/campanhas?view=listen",
        "/entregas",
      ].includes(path)
    )
      await shot(path.slice(1).split("?")[0]);
    for (let width of [360, 390, 768, 1100, 1200, 1331, 1363]) {
      await p.setViewportSize({ width, height: 900 });
      let w = await p.evaluate(
        () =>
          document.documentElement.scrollWidth +
          innerWidth -
          document.documentElement.clientWidth,
      );
      if (width === 1331 && path === "/")
        assert.equal(
          await p
            .locator(".dashboard>.stack")
            .first()
            .evaluate((e) => e.offsetWidth),
          663,
        );
      if (w > width) errors.push([path, width, w]);
    }
  }
  await p.goto(base + "/resultados");
  await p.locator(".period button").first().click();
  await p.locator(".trend button").last().click();
  await p.locator(".chip").click();
  await p.goto(base + "/app");
  await p.waitForSelector("aside .office");
  await p.locator("aside .office").click();
  await p.locator("dialog .line").first().click();
  await p.waitForSelector(".spotlightSong");
  await shot("criador");
  await p.locator(".songActions button").first().click();
  await p.waitForSelector(".proposal");
  await shot("proposta");
  await p.setViewportSize({ width: 360, height: 800 });
  await shot("proposta-mobile");
  assert.equal(
    await p.evaluate(
      () =>
        document.documentElement.scrollWidth +
        innerWidth -
        document.documentElement.clientWidth,
    ),
    360,
  );
  const calls = [];
  p.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/")) calls.push(r.url());
  });
  await p.goto(base + "/app/demo/onboarding");
  const input = (n) => p.locator(".trial [name=" + n + "]");
  const next = (title) => p.getByText(title, { exact: true }).click();
  for (const [role, choice] of [
    ["criador", ""],
    ["artista", "Artista solo"],
    ["produtor", "Vários artistas"],
    ["marca", "Marca"],
  ]) {
    await next(choice ? "Produtor" : "Criador");
    if (choice) await next(choice);
    await input("user").fill("Nina");
    if (choice) await input("name").fill("Nome QA");
    else {
      await input("handle").fill("@nina");
      await input("adult").check();
    }
    if (role === "artista")
      await input("url").fill("https://instagram.com/nina");
    await next("Continuar");
    for (const genre of ["Pop", "Rock", "Sertanejo"]) await next(genre);
    assert.ok(await p.getByText("Funk", { exact: true }).isDisabled());
    await next("Continuar");
    await input("TikTok").fill("@nina");
    await next("Voltar");
    await next("Continuar");
    assert.equal(await input("TikTok").inputValue(), "@nina");
    await next("Entrar no painel");
    await p.locator(".demoBar").waitFor();
    assert.equal(new URL(p.url()).pathname, "/app/demo/" + role);
    assert.equal(
      await p.locator(".office b").first().textContent(),
      choice ? "Nome QA" : "Nina",
    );
    await p.goto(base + "/app/demo/" + role + "/preferencias");
    assert.equal(
      await p.locator("[name=styles]").first().inputValue(),
      "Pop,Rock,Sertanejo",
    );
    assert.equal(
      await p.locator("[name=TikTok]").first().inputValue(),
      "https://www.tiktok.com/@nina",
    );
    await next("Refazer cadastro");
  }
  assert.deepEqual(calls, []);
  console.log(errors);
  assert.equal(errors.length, 0);
} finally {
  await b.close();
}

import { all, get, sql, transaction } from "./database.mjs";
import { verify } from "./model.mjs";
const [, , action, org, id, reason] = process.argv;
if (action === "list") {
  for (let row of await all("select id,data from org")) {
    let o = JSON.parse(row.data);
    if (!o.demo)
      console.log(
        row.id,
        o.name,
        o.artists.map(({ id, name, url, verified }) => ({
          id,
          name,
          url,
          verified,
        })),
        o.items.filter((i) => i.state === "Suspenso").map((i) => i.id),
      );
  }
} else {
  verify(
    org && id && reason,
    "Informe ação, escritório, identificador e motivo.",
  );
  await transaction(org, async () => {
    let o = JSON.parse(
      (await get("select data from org where id=?", org)).data,
    );
    if (["verify", "suspend"].includes(action)) {
      let artist = o.artists.find((x) => x.id === id);
      artist.verified = action === "verify";
      if (!artist.verified)
        for (let i of o.items)
          if (
            i.state === "Convite" &&
            o.campaigns.some((c) => c.artist === id && c.id === i.cid)
          ) {
            i.state = "Suspenso";
            i.rev++;
          }
    } else {
      let i = o.items.find((x) => x.id === id);
      verify(i.state === "Suspenso" && ["resume", "revoke"].includes(action));
      i.state = action === "resume" ? "Convite" : "Revogado";
      i.rev++;
    }
    o.events.push({
      a: action,
      id,
      reason,
      user: process.env.USER,
      at: Date.now(),
    });
    await sql("update org set data=? where id=?", JSON.stringify(o), org);
  });
}

import { updatePortfolio } from "./portfolio.mjs";
import { creatorInfo, styles, social, signupSocial } from "./market.mjs";
import {
  payLabel,
  paymentMethods,
  reported,
  day,
  cost,
  verify as check,
  link,
  post,
  pending,
  live,
  sum,
  checked,
  late,
} from "./model.mjs";
export const email = (v) => {
  let e = String(v || "")
    .trim()
    .toLowerCase();
  check(/^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]+$/.test(e), "E-mail inválido");
  return e;
};
const int = (v, min = 0) => {
  check(
    Number.isSafeInteger(v) && v >= min && v < 1e13,
    "Confira os valores e prazos.",
  );
  return v;
};
const str = (v) => {
  check(typeof v === "string" && v.trim(), "Preencha os campos obrigatórios.");
  return v.trim();
};
function validateBudget(c, items) {
  if (c.unlimited === true) return;
  const liveItems = items.filter((i) => i.cid === c.id && live(i));
  const count = new Set(liveItems.map((i) => i.email)).size;
  check(
    count <= c.slots,
    "Vagas insuficientes. Excesso de " +
      (count - c.slots) +
      " participante(s).",
  );
  const total = sum(liveItems, (i) =>
    Math.max(i.cap, i.change?.terms?.cap || 0),
  );
  check(
    total <= c.budget,
    "Faltam R$ " + ((total - c.budget) / 100).toFixed(2) + " de orçamento.",
  );
}
// In particular, freeze missing fields on legacy offers before replacing media.
function freezeTerms(c, items) {
  const { budget, slots, unlimited, owner, revision, ...original } = c;
  for (const item of items.filter((i) => i.cid === c.id)) {
    const key = item.state === "Aceito" ? "agreement" : "offer";
    const saved = item[key] || item.offer;
    if (
      saved &&
      item[key] &&
      [
        "name",
        "audio",
        "cover",
        "from",
        "to",
        "share",
        "duration",
        "pay",
        "due",
        "base",
        "cap",
        "rate",
        "rounds",
        "tolerance",
        "licenseDays",
        "preview",
      ].every((k) => Object.hasOwn(saved, k))
    )
      continue;
    item[key] = {
      ...original,
      cover: c.cover ?? null,
      duration: c.duration ?? null,
      share: c.share ?? 0,
      attribution: c.attribution ?? "",
      preview: !!c.preview,
      rounds: c.rounds ?? 2,
      tolerance: c.tolerance ?? 1,
      licenseDays: c.licenseDays ?? 30,
      type: item.type ?? c.type,
      cap: item.cap ?? c.cap,
      due: item.due ?? c.due,
      ...saved,
    };
  }
}
function termsFor(c, offer = {}) {
  let { budget, slots, unlimited, owner, ...terms } = c;
  if (offer.type) terms.type = str(offer.type);
  check(["Reel", "TikTok", "UGC"].includes(terms.type));
  if (offer.official) terms.official = link(offer.official);
  check(
    c.type === terms.type || offer.official,
    "Informe a referência para o novo formato.",
  );
  if (offer.base != null) {
    terms.base = int(offer.base);
    terms.cap =
      terms.rate || terms.share ? int(offer.cap, terms.base) : terms.base;
  }
  if (!post(terms)) {
    terms.rate = 0;
    terms.free = 0;
    if (!terms.share) terms.cap = terms.base;
  }
  check(
    terms.cap > 0 && terms.base <= terms.cap,
    "Confira o teto por entrega.",
  );
  return terms;
}
export async function mutate(req, { get, mail, base, uuid, support }) {
  let { o, s, team, owner, body: b } = req,
    { action: a, id } = b,
    now = Date.now();
  check(s);
  if (!o && a === "setup") {
    const role = b.role ?? "artist";
    check(
      ["creator", "brand", "artist"].includes(role),
      "Escolha o tipo de conta.",
    );
    const creator = role === "creator";
    if (creator) check(b.adult, "Confirme que você tem 18 anos ou mais.");
    const user = str(b.user);
    const { links, network, url, handle } = signupSocial(b);
    const solo = role === "artist" && b.solo === true;
    const artists = [];
    if (solo) {
      const tags = styles(b.styles);
      const artist = {
        id: uuid(),
        name: str(b.name),
        styles: tags,
        genre: tags.join(", "),
        url,
        verified: false,
      };
      artists.push(artist);
      if (support)
        await mail(
          { demo: false },
          uuid(),
          support,
          "Conferir vínculo " +
            artist.name +
            " " +
            artist.url +
            " • " +
            s.org +
            " " +
            artist.id,
        );
    }
    return {
      styles: styles(b.styles),
      social: links,
      accountEmail: s.email,
      role,
      ...(creator
        ? {
            profiles: {
              [s.email]: {
                name: user,
                handle,
                network,
                styles: styles(b.styles),
                social: links,
                visible: !!b.visible,
                marketId: uuid(),
                mode: "UGC",
                ...creatorInfo(b),
                portfolio: "",
              },
            },
          }
        : {}),
      name: creator ? user : str(b.name),
      owner: creator ? null : s.email,
      user: str(b.user),
      members: [],
      artists,
      solo,
      items: [],
      contacts: [],
      campaigns: [],
      blocked: [],
      events: [],
    };
  }
  check(o);
  let c = o.campaigns.find((c) => c.id === id),
    i = o.items.find((i) => i.id === id),
    p = o.contacts.find((p) => p.id === id);
  let file = async (path, type) => {
    check(
      typeof path === "string" &&
        path.startsWith("/api/file/") &&
        (
          await get(
            "select mime from asset where org=? and id=?",
            s.org,
            path.slice(10),
          )
        )?.mime.startsWith(type),
      "Arquivo inválido.",
    );
    return path;
  };
  const notify = async (x, text, who = x.email, key = uuid()) =>
    await mail(
      o,
      key,
      who,
      text + "\n" + base + "/convite/" + s.org + "/" + x.id,
    );
  if (a === "message" || a === "readChat") {
    check(
      i && i.state === "Aceito" && (team || i.email === s.email),
      "A conversa só está disponível em parcerias aceitas.",
    );
    const side = team ? "team" : "creator";
    if (a === "message") {
      const text = str(b.text);
      check(text.length <= 2000, "Use até 2.000 caracteres.");
      i.messages ??= [];
      i.messages.push({
        id: uuid(),
        side,
        name: team
          ? owner
            ? o.user
            : "Equipe"
          : o.profiles?.[s.email]?.name || i.name,
        at: now,
        text,
      });
    } else {
      const pos = (i.messages || []).findIndex((m) => m.id === b.last);
      check(pos >= 0);
      i.seen ??= {};
      i.seen[side] = Math.max(i.seen[side] || 0, pos + 1);
    }
    return o;
  }
  o.events.push({ a, id, at: now, user: s.email });
  if (a === "preferences" || a === "artistStyles") {
    const tags = styles(b.styles);
    if (a === "artistStyles") {
      const artist = o.artists.find((x) => x.id === id);
      check(team && artist);
      artist.styles = tags;
      artist.genre = tags.join(", ");
      return o;
    }
    if (team) {
      if (o.solo) {
        o.artists[0].styles = tags;
        o.artists[0].genre = tags.join(", ");
      }
      o.styles = tags;
      o.social = social(b);
    } else {
      const profile = o.profiles?.[s.email];
      check(profile, "Complete o perfil primeiro.");
      Object.assign(profile, {
        styles: tags,
        social: social(b),
        visible: !!b.visible,
        marketId: profile.marketId || uuid(),
      });
    }
    return o;
  }
  if (a === "editCampaign") {
    check(
      team && ["Aberta", "Pausada"].includes(c?.state),
      "Esta campanha não está disponível para edição.",
    );
    check(
      (c.revision ?? 0) === b.revision,
      "Outra pessoa editou esta campanha. Atualize a página antes de continuar.",
    );
    const next = { ...c, revision: b.revision + 1, preview: !!b.preview };
    for (const key of ["goal", "rules", "rights", "cancel"])
      next[key] = str(b[key]);
    for (const key of ["rounds", "tolerance"]) next[key] = int(b[key]);
    next.duration = b.duration == null ? null : int(b.duration, 1);
    check(next.duration <= 3600, "A duração máxima é de 3.600 segundos.");
    if (!c.unlimited) {
      next.slots = int(b.slots, 1);
      next.budget = int(b.budget, 1);
      check(
        next.budget >= c.cap,
        "O orçamento precisa cobrir o cachê de ao menos uma entrega.",
      );
    }
    validateBudget(next, o.items);
    freezeTerms(c, o.items);
    Object.assign(c, next);
    return o;
  }
  if (a === "listing") {
    check(team && c && c.state === "Aberta");
    c.listed = !!b.listed;
    c.revision = (c.revision ?? 0) + 1;
    return o;
  }
  if (
    ["feature", "credits", "removePhoto", "removeClip", "pinClip"].includes(a)
  ) {
    const profile = o.profiles?.[s.email];
    check(
      profile && (!team || a === "removePhoto"),
      "Complete o seu perfil primeiro.",
    );
    updatePortfolio(profile, b);
    return o;
  }
  if (a === "profile") {
    check(b.adult);
    o.profiles ??= {};
    const previous = o.profiles[s.email] || {};
    o.profiles[s.email] = {
      ...previous,
      ...(b.formats !== undefined ? creatorInfo(b) : {}),
      marketId: previous.marketId || uuid(),
      ...(b.styles !== undefined
        ? { styles: styles(b.styles), social: social(b), visible: !!b.visible }
        : {}),
      name: str(b.name),
      handle: str(b.handle),
      network: str(b.network),
      mode: str(b.mode),
      bio: String(b.bio ?? previous.bio ?? "")
        .trim()
        .slice(0, 350),
      city: String(b.city ?? previous.city ?? "")
        .trim()
        .slice(0, 80),
      portfolio: b.portfolio,
    };
    return o;
  }
  if (a === "block") {
    o.blocked = o.blocked.includes(s.email)
      ? o.blocked.filter((x) => x !== s.email)
      : [...o.blocked, s.email];
    return o;
  }
  if (i) {
    c = o.campaigns.find((c) => c.id === i.cid);
    check(team || i.email === s.email);
    let original = c;
    c = { ...c, ...(i.agreement || i.offer), state: original.state };
    let mine = !team && i.email === s.email;
    if (
      ["Ouvir", "Falha", "Abertura", "Revisar", "WhatsApp", "Copiar"].includes(
        a,
      )
    )
      return o;
    check(
      i.rev === b.rev,
      "Este item foi atualizado. Recarregue para ver a decisão mais recente.",
    );
    let log = (text, extra = {}) =>
      i.history.push({
        at: now,
        text,
        author: team ? "Equipe" : "Criador",
        ...extra,
      });
    i.rev++;
    if (a === "report") {
      check(mine && live(i));
      if (i.state === "Convite") i.state = "Suspenso";
      log("Denúncia registrada");
      await mail(
        o,
        uuid(),
        support || o.owner,
        "Denúncia " + s.org + "/" + id + " " + str(b.reason),
      );
    } else if (a === "resume") {
      check(team && o.demo && i.state === "Suspenso");
      i.state = "Convite";
    } else if (a === "remind") {
      check(team && live(i));
      await notify(
        i,
        "Lembrete • " + c.name,
        i.email,
        id + "manual" + Math.floor(now / day),
      );
    } else if (["accept", "decline", "revoke"].includes(a)) {
      check(
        i.state === "Convite" && (a === "revoke" ? team : mine),
        "Convite indisponível ou expirado.",
      );
      if (a === "accept") {
        check(
          !o.blocked.includes(s.email) &&
            b.adult &&
            str(b.handle) === i.handle &&
            c.audio &&
            c.state === "Aberta",
          "Confira seu @, sua idade e as condições.",
        );
        i.accepted = now;
        i.agreement = termsFor(c);
        i.version = 1;
        i.agreement.budget = i.agreement.slots = i.agreement.owner = undefined;
        i.state = "Aceito";
        await notify(i, "Convite aceito", o.owner);
      } else i.state = a === "decline" ? "Recusado" : "Revogado";
      log(i.state);
    } else {
      check(i.state === "Aceito");
      if (a === "requestChange" || a === "requestCancel") {
        check(
          !i.change &&
            !checked(i) &&
            !reported(i) &&
            !i.dispute &&
            c.state !== "Encerrada",
          "Há uma pendência ou entrega aprovada.",
        );
        let change = {
          at: now,
          team: !!team,
          reason: str(b.reason),
          cancel: a === "requestCancel",
        };
        if (!change.cancel) {
          check(team);
          change.terms = {
            ...termsFor(c, b),
            due: int(b.due, now),
            rules: str(b.rules),
            rights: str(b.rights),
          };
          check(
            change.terms.type === i.type &&
              change.terms.due <= c.pay &&
              change.terms.due >= c.start,
            "Confira a data de vencimento e o formato.",
          );
        }
        i.change = change;
        validateBudget(original, o.items);
        log(
          (change.cancel ? "Proposta de cancelamento" : "Novas condições") +
            " • " +
            change.reason,
          { proposal: change },
        );
        await notify(
          i,
          "Confirme a proposta de alteração",
          team ? i.email : o.owner,
        );
      } else if (a === "agreeChange" || a === "denyChange") {
        check(i.change && !!team !== i.change.team && !checked(i));
        if (a === "agreeChange") {
          if (i.change.cancel) {
            i.state = "Cancelado";
            log("Cancelamento acordado");
          } else {
            check(
              i.change.terms.due > now,
              "Prazo expirado. Recuse e peça uma nova proposta.",
            );
            i.previous ??= [];
            i.previous.push({ at: i.accepted, terms: termsFor(c) });
            i.adjustments = 0;
            i.agreement = i.change.terms;
            i.accepted = now;
            i.due = i.agreement.due;
            i.cap = i.agreement.cap;
            i.version = (i.version || 1) + 1;
            log("Alteração aceita • versão " + i.version);
          }
        } else log("Alteração recusada");
        i.change = null;
        await notify(i, "Resposta à proposta", team ? i.email : o.owner);
      } else if (a === "submit") {
        check(
          mine &&
            ["Ajuste", "Pendente", "Aguardando link"].includes(i.status) &&
            c.state !== "Pausada",
        );
        let preview = c.preview && !i.ready;
        let url = link(str(b.url), preview ? null : i.type);
        if (!preview && post(i)) {
          check(
            !o.items.some(
              (x) =>
                x.id !== id &&
                x.history.some(
                  (h) =>
                    h.postId === url.split("/").filter(Boolean).at(-1) &&
                    x.type === i.type,
                ),
            ),
            "Este post já foi enviado.",
          );
          i.published = int(b.published, 1);
          check(
            i.published <= now && i.published >= c.start,
            "Confira a data da publicação.",
          );
        }
        i.submitted = now;
        i.submission = url;
        i.status = "Em revisão";
        log(preview ? "Prévia enviada" : "Link enviado", {
          url,
          postId:
            !preview && post(i) ? url.split("/").filter(Boolean).at(-1) : null,
        });
        await notify(i, "Nova entrega", o.owner);
      } else if (a === "adjust" || a === "approve") {
        check(
          team && i.status === "Em revisão" && !i.change,
          "Resolva qualquer alteração pendente antes de revisar.",
        );
        if (a === "adjust") {
          check(
            (i.adjustments || 0) < (c.rounds ?? 2),
            "Limite de rodadas atingido. Negocie novas condições.",
          );
          i.adjustments = (i.adjustments || 0) + 1;
          i.status = "Ajuste";
          i.due = int(b.due, now);
          log("Ajuste • " + str(b.reason));
          await notify(i, "Ajuste solicitado");
        } else {
          check(b.confirm);
          if (c.preview && !i.ready) {
            i.ready = true;
            i.status = "Aguardando link";
          } else {
            i.status = post(i) ? "Publicado" : "Aprovado";
            if (post(i)) i.url = i.submission;
            i.amount = cost(c);
            i.approved = now;
            if (i.amount != null) i.calculated = now;
            if (!post(i)) i.licenseEnd = now + (c.licenseDays || 30) * day;
          }
          log(i.status);
          await notify(i, "Entrega aprovada");
        }
      } else if (a === "early") {
        check(mine && pending(i) && !i.early && !i.reading);
        let at = int(b.at, i.published + day);
        check(
          at <= now && at < i.published + 7 * day,
          "A leitura preliminar começa em D+1 e termina antes de D+7.",
        );
        i.early = { at, views: int(b.views) };
        log("Leitura preliminar • " + i.early.views + " views", i.early);
      } else if (a === "metrics") {
        check(mine && pending(i) && !i.reading);
        let at = int(b.at, i.published);
        check(
          at <= now && at >= i.published + 7 * day,
          "A coleta começa 168 horas após a publicação.",
        );
        i.reading = {
          at,
          views: int(b.views),
          likes: int(b.likes),
          comments: int(b.comments),
          shares: b.shares == null ? null : int(b.shares),
          saves: b.saves == null ? null : int(b.saves),
          previous: i.history.findLast((h) => h.file)?.at || null,
          file: await file(b.file, "image"),
          outside: at > i.published + 8 * day,
        };
        log("Dados enviados", i.reading);
        await notify(i, "Conferir captura", o.owner);
      } else if (a === "validate" || a === "reject") {
        check(team && i.reading);
        if (a === "validate") {
          check(b.confirm);
          if (i.reading.outside || i.early?.views > i.reading.views)
            str(b.reason);
          i.metric = i.reading;
          if (!c.share) {
            i.amount = cost(c, i.metric.views);
            i.calculated = now;
          }
          log("Dados conferidos " + (b.reason || ""));
        } else log("Refazer captura • " + str(b.reason));
        i.reading = null;
        await notify(i, "Conferência de dados atualizada");
      } else if (a === "revenue") {
        check(
          team &&
            c.share &&
            checked(i) &&
            !reported(i) &&
            (i.revenue == null || i.dispute),
          "Receita indisponível para alteração.",
        );
        i.revenue = int(b.revenue);
        i.source = str(b.source);
        i.amount = cost(c, null, i.revenue);
        i.calculated = now;
        log(
          "Receita atribuída • " +
            (i.revenue / 100).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            }) +
            " • " +
            i.source,
        );
        await notify(i, "Cachê calculado sobre a receita atribuída");
      } else if (a === "dispute") {
        check(mine && !i.dispute && !i.received && checked(i));
        check(
          reported(i) ||
            !i.calculated ||
            now <= i.calculated + 2 * day ||
            (!reported(i) && now > c.pay),
          "Prazo de contestação encerrado. Procure o suporte.",
        );
        i.dispute = str(b.reason);
        if (reported(i)) i.paymentIssue = true;
        log("Contestação • " + i.dispute);
        await notify(i, "Contestação aberta", o.owner);
        if (c.state === "Encerrada") c.state = "Em apuração";
      } else if (a === "resolve") {
        check(team && i.dispute);
        log("Resolução • " + str(b.reason));
        if (i.paymentIssue) {
          i.payment = null;
          i.paid = null;
          i.paymentIssue = false;
          log(
            "Registro devolvido para correção. O recebimento continua em aberto.",
          );
        }
        i.dispute = null;
        await notify(i, "Resposta à contestação");
      } else if (a === "paid") {
        check(
          team &&
            checked(i) &&
            i.amount > 0 &&
            !reported(i) &&
            !i.received &&
            !i.dispute &&
            (!c.rate || !pending(i)),
          "Pagamento indisponível. Confira a apuração e as pendências.",
        );
        check(
          b.amount === i.amount && b.confirm === true,
          "Confirme o valor integral do cachê.",
        );
        check(paymentMethods.includes(b.method), "Selecione como pagou.");
        const at = int(b.at, 1);
        check(
          at <= now && at >= Math.floor((i.accepted || 0) / 60000) * 60000,
          "Informe uma data entre o aceite e agora.",
        );
        const provider = str(b.provider),
          reference = b.reference ? str(b.reference) : "";
        check(
          provider.length >= 2 &&
            provider.length <= 80 &&
            reference.length <= 100,
          "Revise a instituição e a referência.",
        );
        const proof = b.proof ? await file(b.proof, "receipt:") : null;
        check(
          proof || reference.length >= 5,
          "Anexe o comprovante ou informe uma referência com pelo menos 5 caracteres.",
        );
        i.payment = {
          method: b.method,
          at,
          provider,
          reference,
          proof,
          amount: i.amount,
          reportedAt: now,
        };
        log("Pagamento informado • aguardando confirmação", {
          payment: i.payment,
        });
        await notify(i, "Confira o pagamento e confirme se recebeu");
      } else if (a === "receive") {
        check(
          mine &&
            reported(i) &&
            !i.received &&
            !i.dispute &&
            b.confirm === true &&
            b.amount === i.amount &&
            (!i.payment || i.payment.amount === i.amount),
          "Confira o valor recebido antes de confirmar.",
        );
        i.paid = i.payment?.at || i.paid;
        i.received = now;
        log("Recebimento confirmado");
        await notify(i, "Recebimento confirmado pelo criador", o.owner);
      } else check(false);
    }
    return o;
  }
  check(team);
  if (a === "saveTrack" || a === "saveBrief") {
    const tracks = a === "saveTrack";
    const list = tracks ? (o.tracks ??= []) : (o.briefs ??= []);
    const prev = list.find((x) => x.id === id);
    check(!id || prev, "Registro indisponível.");
    const v = { id: prev?.id || uuid(), name: str(b.name), updated: now };
    if (tracks) {
      check(
        o.artists.some((x) => x.id === b.artist),
        "Selecione o artista.",
      );
      v.artist = b.artist;
      v.version = str(b.version);
      v.official = b.official ? link(b.official) : "";
      v.from = int(Number(b.from));
      v.to = int(Number(b.to));
      check(v.to > v.from, "Confira o trecho.");
      if (b.audio) {
        if (o.demo && b.audio === "/demo.mp3") {
          v.audio = b.audio;
          check(v.to <= 60);
        } else {
          v.audio = await file(b.audio, "audio");
          check(
            v.to <=
              (
                await get(
                  "select duration from audio where id=?",
                  v.audio.slice(10),
                )
              )?.duration,
            "O trecho termina depois do áudio.",
          );
        }
      }
    } else {
      check(["Reel", "TikTok", "UGC"].includes(b.type));
      Object.assign(v, {
        rules: str(b.rules),
        rights: str(b.rights),
        goal: str(b.goal),
        type: b.type,
      });
    }
    if (prev) Object.assign(prev, v);
    else list.unshift(v);
    return o;
  }
  if (a === "soloMode") {
    check(
      owner &&
        !o.demo &&
        o.role !== "brand" &&
        o.artists.length === 1 &&
        !o.members.length,
      "A modalidade solo exige um artista e nenhum gestor.",
    );
    o.solo = b.solo === true;
    if (o.solo)
      o.styles = o.artists[0].styles?.length
        ? o.artists[0].styles
        : o.styles || [];
    return o;
  }
  if (a === "member") {
    check(owner && !o.demo && !o.solo);
    o.members.push(email(b.email));
    await mail(
      o,
      uuid(),
      email(b.email),
      "Acesse a equipe " + o.name + " em " + base + "/?org=" + s.org,
    );
  } else if (a === "artist") {
    check(!o.solo, "Esta conta é de artista solo.");
    let artist = {
      id: uuid(),
      name: str(b.name),
      styles: styles(b.styles ?? (b.genre ? undefined : o.styles)),
      genre:
        b.styles !== undefined ? styles(b.styles).join(", ") : str(b.genre),
      url: link(b.url),
      verified: !!o.demo,
    };
    o.artists.push(artist);
    if (support)
      await mail(
        o,
        uuid(),
        support,
        "Conferir vínculo " +
          artist.name +
          " " +
          artist.url +
          " • " +
          s.org +
          " " +
          artist.id,
      );
  } else if (a === "contact") {
    let handle = "@" + str(b.handle).replace(/^@/, "").toLowerCase();
    check(
      !o.contacts.some((x) => x.handle === handle && x.type === b.type),
      "Contato existente • " + handle,
    );
    o.contacts.push({
      id: uuid(),
      name: str(b.name),
      handle,
      email: email(b.email),
      type: str(b.type),
    });
  } else if (a === "fav") {
    p.fav = !p.fav;
  } else if (a === "campaign" || a === "reviseCampaign") {
    const editing = a === "reviseCampaign";
    if (editing) {
      check(
        !b.draft && ["Aberta", "Pausada"].includes(c?.state),
        "Esta campanha não está disponível para edição.",
      );
      check(
        (c.revision ?? 0) === b.revision,
        "A campanha mudou. Reabra a edição para ver os dados atualizados.",
      );
      check(c.artist === b.artist, "Mantenha o artista original da campanha.");
    } else check(!id || c?.state === "Rascunho");
    let artist = o.artists.find((x) => x.id === b.artist);
    check(artist, "Cadastre seu artista.");
    let v = { id: id || uuid(), state: b.draft ? "Rascunho" : "Aberta" };
    for (let k of [
      "name",
      "artist",
      "version",
      "goal",
      "owner",
      "type",
      "rules",
      "rights",
      "cancel",
      "official",
    ])
      v[k] = b.draft ? String(b[k] || "") : str(b[k]);
    str(v.name);
    for (let k of [
      "start",
      "due",
      "pay",
      "from",
      "to",
      "base",
      "cap",
      "free",
      "rate",
    ])
      v[k] = int(b[k] || 0);
    v.unlimited = b.unlimited === true;
    v.budget = v.unlimited ? null : int(b.budget ?? 0);
    v.slots = v.unlimited ? null : int(b.slots ?? 0);
    v.share = int(b.share || 0);
    check(
      b.model == null || b.model === payLabel(v),
      "Confira o modelo de cachê e seus valores.",
    );
    check(!v.rate || v.cap > v.base, "O teto deve superar o valor fixo.");
    v.attribution = v.share ? str(b.attribution) : "";
    check(
      v.share <= 10000 && (!v.share || (!v.rate && v.cap > v.base)),
      "Confira a porcentagem e o teto do cachê.",
    );
    v.audio =
      o.demo && b.audio === "/demo.mp3"
        ? b.audio
        : b.audio
          ? await file(b.audio, "audio")
          : null;
    v.cover =
      o.demo && [2, 3, 6, 7].includes(b.cover)
        ? b.cover
        : b.cover
          ? await file(b.cover, "image")
          : null;
    v.listed = !!b.listed;
    v.duration = b.duration ? int(b.duration, 1) : null;
    check(!v.duration || v.duration <= 3600, "Confira a duração do vídeo.");
    v.preview = !!b.preview;
    v.licenseDays = int(b.licenseDays || 30, 1);
    v.rounds = int(b.rounds ?? 2);
    v.tolerance = int(b.tolerance ?? 1);
    v.licensedAt = b.licensed ? now : null;
    if (!b.draft) {
      link(v.official);
      check(
        b.licensed &&
          v.audio &&
          v.to > v.from &&
          v.to <=
            (o.demo && v.audio === "/demo.mp3"
              ? 60
              : (
                  await get(
                    "select duration from audio where id=?",
                    v.audio.slice(10),
                  )
                )?.duration),
        "Confira o áudio, o trecho e a autorização.",
      );
      check(
        ["Reel", "TikTok", "UGC"].includes(v.type) &&
          v.start < v.due &&
          v.due > now &&
          v.pay >= v.due,
        "Confira as datas.",
      );
      check(
        (v.unlimited || (v.slots && v.budget >= v.cap)) &&
          v.cap >= v.base &&
          v.cap &&
          (v.share || v.rate || v.cap === v.base) &&
          (!v.rate || post(v)),
        "Confira vagas, orçamento e teto.",
      );
    }
    if (editing) {
      v.state = c.state;
      v.revision = b.revision + 1;
      validateBudget(v, o.items);
      freezeTerms(c, o.items);
    }
    if (c) Object.assign(c, v);
    else o.campaigns.unshift(v);
  } else if (a === "invite") {
    check(
      c?.state === "Aberta" &&
        o.artists.find((x) => x.id === c.artist).verified,
      "Confirme o vínculo do artista antes de convidar.",
    );
    check(Array.isArray(b.ids) && b.ids.length);
    check(new Set(b.ids).size === b.ids.length);
    for (let pid of b.ids) {
      let x = o.contacts.find((p) => p.id === pid);
      let offer = termsFor(c, b.offers?.[pid]);
      let sibling = o.items.find(
        (y) => y.cid === id && live(y) && x?.email === y.email,
      );
      let piece = sibling?.piece || uuid();
      if (sibling) sibling.piece = piece;
      check(
        x &&
          x.email !== o.owner &&
          !o.members.includes(x.email) &&
          !o.blocked.includes(x.email) &&
          !o.items.some(
            (y) =>
              y.cid === id &&
              live(y) &&
              x.email === y.email &&
              y.type === offer.type,
          ),
        "Contato indisponível ou já convidado.",
      );
      let t = {
        ...x,
        cid: id,
        id: uuid(),
        state: "Convite",
        status: "Pendente",
        expires: Math.min(c.due, now + 3 * day),
        due: c.due,
        cap: offer.cap,
        type: offer.type,
        offer,
        piece,
        history: [],
        rev: 1,
      };
      check(t.expires > now, "Prazo encerrado.");
      o.items.unshift(t);
      validateBudget(c, o.items);
      await notify(t, "Convite de " + o.name + " • " + c.name);
    }
  } else if (a === "phase") {
    let list = o.items.filter((i) => i.cid === id && live(i));
    check(
      c &&
        !["Rascunho", "Encerrada", "Cancelada"].includes(c.state) &&
        ["Aberta", "Pausada", "Em apuração", "Encerrada", "Cancelada"].includes(
          b.phase,
        ),
    );
    if (b.phase === "Cancelada") {
      check(
        owner && list.every((i) => i.state !== "Aceito"),
        "Resolva os compromissos aceitos antes de cancelar.",
      );
      for (let i of list) {
        i.state = "Revogado";
        i.rev++;
      }
    }
    if (b.phase === "Encerrada")
      check(
        owner &&
          list.every(
            (i) =>
              i.state === "Aceito" &&
              checked(i) &&
              !i.dispute &&
              !i.change &&
              !pending(i) &&
              i.amount != null,
          ),
        "Resolva os convites, entregas, medições e contestações pendentes.",
      );
    c.state = b.phase;
    c.revision = (c.revision ?? 0) + 1;
  } else check(false);
  return o;
}

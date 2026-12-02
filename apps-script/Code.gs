/**
 * Backend da landing page dos testadores do Orbity (Google Apps Script + Google Sheets).
 *
 * GET  → status público do teste fechado (sem e-mails): total de inscritos, meta, fase, dia do teste.
 * POST → cadastra um testador { nome, email, aceite, site } e devolve a posição na fila.
 *
 * Planilha:
 *   Aba "Inscricoes": Data | Nome | Email
 *   Aba "Config":     chave | valor  (editada pela equipe)
 *     status            inscricoes | aberto | encerrado
 *     inicio_teste      AAAA-MM-DD (dia 1 do teste fechado; deixe vazio antes de abrir)
 *     link_participacao URL de participação da Play Console (só é exibida com status "aberto")
 *     link_play         URL do app na Play Store
 *     meta              12
 *
 * Rode setup() uma vez para criar as abas. Veja apps-script/README.md.
 */

const ABA_INSCRICOES = "Inscricoes";
const ABA_CONFIG = "Config";
const PADROES = {
  status: "inscricoes",
  inicio_teste: "",
  link_participacao: "",
  link_play: "",
  meta: 12,
};

function setup() {
  const ss = SpreadsheetApp.getActive();
  const insc = ss.getSheetByName(ABA_INSCRICOES) || ss.insertSheet(ABA_INSCRICOES);
  if (insc.getLastRow() === 0) insc.appendRow(["Data", "Nome", "Email"]);
  insc.setFrozenRows(1);
  const cfg = ss.getSheetByName(ABA_CONFIG) || ss.insertSheet(ABA_CONFIG);
  if (cfg.getLastRow() === 0) {
    cfg.appendRow(["chave", "valor"]);
    Object.keys(PADROES).forEach((k) => cfg.appendRow([k, PADROES[k]]));
  }
}

function lerConfig_() {
  const cfg = SpreadsheetApp.getActive().getSheetByName(ABA_CONFIG);
  const out = Object.assign({}, PADROES);
  if (!cfg) return out;
  cfg.getDataRange().getValues().slice(1).forEach(([k, v]) => {
    if (k) out[String(k).trim()] = v;
  });
  return out;
}

function emails_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ABA_INSCRICOES);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues().map((r) => String(r[0]).trim().toLowerCase());
}

function status_() {
  const cfg = lerConfig_();
  const total = new Set(emails_()).size;
  const tz = Session.getScriptTimeZone();
  let dia = 0;
  if (cfg.inicio_teste) {
    const inicio = new Date(cfg.inicio_teste);
    const hoje = new Date(Utilities.formatDate(new Date(), tz, "yyyy-MM-dd"));
    dia = Math.max(0, Math.floor((hoje - inicio) / 86400000) + 1);
  }
  const aberto = cfg.status === "aberto";
  return {
    ok: true,
    inscritos: total,
    meta: Number(cfg.meta) || 12,
    status: String(cfg.status || "inscricoes"),
    inicio: cfg.inicio_teste ? Utilities.formatDate(new Date(cfg.inicio_teste), tz, "yyyy-MM-dd") : "",
    dia: Math.min(dia, 14),
    linkParticipacao: aberto ? String(cfg.link_participacao || "") : "",
    linkPlay: aberto ? String(cfg.link_play || "") : "",
    atualizadoEm: new Date().toISOString(),
  };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_(status_());
}

function doPost(e) {
  let dados;
  try {
    dados = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, erro: "formato" });
  }
  // Campo-isca: robôs preenchem, pessoas não veem.
  if (dados.site) return json_({ ok: true, posicao: 0 });

  const nome = String(dados.nome || "").trim().slice(0, 80);
  const email = String(dados.email || "").trim().toLowerCase().slice(0, 120);
  if (nome.length < 2) return json_({ ok: false, erro: "nome" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, erro: "email" });
  if (dados.aceite !== true) return json_({ ok: false, erro: "aceite" });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const lista = emails_();
    const ja = lista.indexOf(email);
    if (ja >= 0) return json_(Object.assign(status_(), { jaInscrito: true, posicao: ja + 1 }));
    SpreadsheetApp.getActive().getSheetByName(ABA_INSCRICOES).appendRow([new Date(), nome, email]);
    return json_(Object.assign(status_(), { posicao: lista.length + 1 }));
  } finally {
    lock.releaseLock();
  }
}

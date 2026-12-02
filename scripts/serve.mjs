// Servidor estático mínimo para ver a página localmente: node scripts/serve.mjs [porta]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const port = Number(process.argv[2] ?? process.env.PORT ?? 4173);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png" };

// /mock-api imita o Apps Script (apps-script/Code.gs) para testar localmente: abra /?api=/mock-api.
// /mock-api?status=aberto&dia=3 muda a fase; /mock-api?add=1 soma um inscrito falso.
// Começa vazio, como o teste real (nenhum testador inscrito ainda).
const mock = { inscritos: new Set(), status: "inscricoes", dia: 0 };
function mockStatus() {
  const aberto = mock.status === "aberto";
  return {
    ok: true, inscritos: mock.inscritos.size, meta: 12, status: mock.status, dia: mock.dia,
    linkParticipacao: aberto ? "https://play.google.com/apps/testing/io.github.orbita83.orbity" : "",
    linkPlay: aberto ? "https://play.google.com/store/apps/details?id=io.github.orbita83.orbity" : "",
    atualizadoEm: new Date().toISOString(),
  };
}
async function handleMock(req, res, url) {
  const send = (obj) => res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(obj));
  if (req.method === "POST") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const d = JSON.parse(raw || "{}");
    const email = String(d.email || "").trim().toLowerCase();
    if (String(d.nome || "").trim().length < 2) return send({ ok: false, erro: "nome" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send({ ok: false, erro: "email" });
    if (d.aceite !== true) return send({ ok: false, erro: "aceite" });
    const lista = [...mock.inscritos];
    if (mock.inscritos.has(email)) return send({ ...mockStatus(), jaInscrito: true, posicao: lista.indexOf(email) + 1 });
    mock.inscritos.add(email);
    await new Promise((r) => setTimeout(r, 700));
    return send({ ...mockStatus(), posicao: mock.inscritos.size });
  }
  if (url.searchParams.has("status")) mock.status = url.searchParams.get("status");
  if (url.searchParams.has("dia")) mock.dia = Number(url.searchParams.get("dia"));
  if (url.searchParams.has("add")) mock.inscritos.add(`teste${Date.now()}@x.com`);
  return send(mockStatus());
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/mock-api") return handleMock(req, res, url);
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(root, path));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" }).end(body);
  } catch {
    res.writeHead(404).end("Não encontrado");
  }
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`));

# orbitytesters

Landing page para recrutar testadores do teste fechado do Orbity na Google Play (12 testadores por 14 dias).

O visual segue o **Orbity Design System (ODS)**, tema cósmico. Os valores não são escritos à mão: `tokens.css` é gerado a partir de `src/view/theme/tokens.ts` do repositório Orbity, e os logos vêm de `design-system/images/brand/`.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `index.html` | Página |
| `styles.css` | Estilos e animações; usa as variáveis de `tokens.css` |
| `app.js` | Céu animado, demonstração interativa do app, jornada de 14 dias, FAQ, copiar e-mail |
| `signup.js` | Andamento ao vivo do teste fechado, passo a passo de inscrição e os 3 passos de acesso |
| `config.js` | URL do backend (Apps Script), intervalo de atualização e links |
| `apps-script/` | Backend no Google Sheets: código e instruções de publicação |
| `tokens.css` | Gerado do ODS (semânticos, cósmicos e de componente); não editar |
| `assets/` | Logo e símbolo copiados do ODS |
| `scripts/sync-ods.mjs` | Regenera `tokens.css` e `assets/` |
| `scripts/serve.mjs` | Servidor local para ver a página |

Com movimento reduzido ativado no sistema, céu, órbita, pulsos e transições param (regra de `motion.*` do ODS).

## Atualizar os tokens

Com o repositório Orbity ao lado deste (`../Orbity`) e suas dependências instaladas:

```sh
node scripts/sync-ods.mjs
```

Ou informe outro caminho: `node scripts/sync-ods.mjs /caminho/para/Orbity`.

## Ver localmente

Rode `node scripts/serve.mjs` e abra http://127.0.0.1:4173/. Não há etapa de build.

Para testar o cadastro e o painel ao vivo sem o Google, abra http://127.0.0.1:4173/?api=/mock-api (backend falso em memória). Mude a fase com `/mock-api?status=aberto&dia=3` e some inscritos com `/mock-api?add=1`; a página atualiza sozinha em até 20 s.

## Acesso ao app

O acesso é feito pelo próprio testador, em 3 passos mostrados na seção `#acesso` da página:

1. Entrar no grupo [teste-orbity](https://groups.google.com/g/teste-orbity) (`teste-orbity@googlegroups.com`), que é a lista de testadores do teste fechado na Play Console.
2. Virar testador em https://play.google.com/apps/testing/io.github.orbita83.orbity.
3. Instalar pela Play Store: https://play.google.com/store/apps/details?id=io.github.orbita83.orbity.

Os links estão escritos direto em `index.html`. O progresso de cada pessoa fica salvo no navegador dela (`localStorage`, chave `orbity-acesso:v1`).

## Cadastro e andamento ao vivo

Siga [apps-script/README.md](apps-script/README.md) para criar a planilha, publicar o script e colar a URL em `config.js`. Sem a URL, o painel mostra a meta sem contagem e a inscrição abre um e-mail pronto para `suporte.orbity@gmail.com`.

## Publicar na Vercel

1. Na Vercel, **Add New → Project** e importe `orbita83/orbitytesters`.
2. Framework Preset: **Other**. Deixe Build Command e Output Directory vazios (site estático na raiz).
3. Deploy. Cada push na `main` publica de novo.

O [`vercel.json`](vercel.json) liga URLs limpas e cabeçalhos de segurança (CSP permitindo só o próprio site e o Google Apps Script). O [`.vercelignore`](.vercelignore) deixa fora do deploy os scripts de desenvolvimento e o código do Apps Script.

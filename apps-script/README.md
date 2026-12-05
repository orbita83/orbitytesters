# Backend dos cadastros (Google Sheets + Apps Script)

A página é estática (publicada na Vercel). Os cadastros e o status ao vivo do teste fechado vêm de um Google Apps Script ligado a uma planilha da equipe. Os e-mails ficam só na planilha; o endereço público (`GET`) devolve apenas números e a fase do teste.

## Publicar (uma vez, ~5 min)

1. Crie uma planilha no Google Drive da conta da equipe (ex.: "Orbity · Testadores").
2. Na planilha: **Extensões → Apps Script**. Apague o conteúdo e cole o arquivo [`Code.gs`](Code.gs).
3. Selecione a função `setup` e clique em **Executar**. Autorize o acesso à planilha. As abas `Inscricoes` e `Config` serão criadas.
4. **Implantar → Nova implantação → Tipo: App da Web**.
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
5. Copie a URL que termina em `/exec` e cole em [`../config.js`](../config.js), no campo `endpoint`.
6. Faça commit e publique o site.

Ao mudar o `Code.gs`, use **Implantar → Gerenciar implantações → Editar → Nova versão** para manter a mesma URL.

## Atualizar o andamento do teste

Edite a aba **Config**. O site lê a planilha a cada 20 segundos, então a mudança aparece sozinha para quem está com a página aberta.

| chave | quando mudar |
| --- | --- |
| `status` | `inscricoes` enquanto a versão não está pronta · `aberto` quando o teste fechado for publicado · `encerrado` ao fim |
| `inicio_teste` | Data do dia 1 do teste (AAAA-MM-DD). O site calcula "dia X de 14". |
| `link_participacao` | Devolvido pela API, mas o site não usa mais: os links de acesso estão fixos em `index.html`. |
| `link_play` | Idem. |
| `meta` | Número mínimo de testadores (12). |

O total de inscritos é contado automaticamente pela aba `Inscricoes` (e-mails repetidos contam uma vez).

## Liberar os testadores na Play Console

Não é preciso copiar e-mails. O teste fechado usa o Google Grupo `teste-orbity@googlegroups.com` como lista de testadores, e cada pessoa entra no grupo sozinha pelos 3 passos da página. A aba `Inscricoes` serve para o contador ao vivo e para contato com quem se inscreveu.

## Privacidade

O formulário informa o que é coletado (nome e e-mail Google), para quê (acompanhar o teste e mandar avisos sobre ele) e como pedir a exclusão (suporte.orbity@gmail.com). A seção "Inscrição de testadores" da política em https://orbita83.github.io/Orbity/privacidade/#testadores descreve este cadastro; mantenha as duas coisas alinhadas se o formulário mudar.

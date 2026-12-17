# CuidaBem — auditoria e consolidação de versões

Data: 2026-12-17
Pasta auditada: `C:\Users\maike\Desktop\cuidabem`
Remote informado: `https://github.com/MaikelDev83/cuidabem.git`

## 1. Conclusão

**Fonte canônica:** `cuidabem-app/`.

Ela é a única versão com o código-fonte organizado (HTML + `manifest.webmanifest` + `sw.js` + assets offline). O desktop é um wrapper dessa pasta, e o arquivo único de APK é um build dela com os assets embutidos.

O `cuidabem-novo/index.html` **não é uma versão independente**: depois de normalizar os assets embutidos, o script principal é idêntico ao de `cuidabem-app/index.html`. As diferenças são apenas:
- 11 assets convertidos para `data:` URI (7 fontes, 3 SVGs de avatar, 1 GIF do html2pdf);
- `tailwind.js`, `html2pdf.bundle.min.js` e `alarm-native.js` embutidos;
- CSS de Inter/Phosphor embutido com as fontes em base64;
- `<link rel="manifest">` removido;
- 3 blocos `<style>` de iframe do html2pdf adicionados pelo processo de build.

## 2. Mapa das versões

| Caminho | Tamanho | SHA-256 (12) | Situação |
|---|---:|---|---|
| `cuidabem-app/index.html` | 207.255 B | `0A05153BCA37` | **Fonte canônica** |
| `cuidabem-app/cuidabem_gest_o_de_cuidadores_domiciliares.html` | 207.255 B | `0A05153BCA37` | Cópia idêntica usada como `start_url` do manifest |
| `cuidabem-desktop/app/index.html` | 207.255 B | `0A05153BCA37` | Cópia gerada da fonte (sync) |
| `cuidabem-novo/index.html` | 3.451.282 B | `394E9B087A77` | Build single-file atual (APK/WebView) |
| `cuidabem-original-apk/index.html` | 3.451.282 B | `394E9B087A77` | **Duplicata exata** do single-file atual |
| `CuidaBem-APK-completo.zip` | 1.462.217 B | entry `394E9B087A77` | ZIP com o mesmo single-file |
| `cuidabem-novo-backup-27-11-2026/index.html` | 82.892 B | `3D8F666EFC11` | Versão antiga, código diferente (`cuidabem-novo-v1`, abas estáticas) |
| `cuidabem-novo-backup-27-11-2026/index-unico.html` | 1.996.040 B | `545DCC217673` | Build single-file da versão antiga |
| `cuidabem-desktop/app/cuidabem-offline/cuidabem-original.html` | 168.078 B | `93D083EDB6B1` | Snapshot antigo do app atual (sem pagamento/sanitize/service worker) |

## 3. Duplicatas e legado

- `cuidabem-original-apk/` é 100% igual a `cuidabem-novo/index.html`. O nome “original” é enganoso: é o build atual.
- `CuidaBem-APK-completo.zip` contém exatamente o `cuidabem-novo/index.html`.
- `cuidabem-novo-backup-27-11-2026/` e o ZIP correspondente são uma versão anterior, com outra chave de armazenamento (`cuidabem-novo-v1`), abas estáticas e sem `payment-modal`, `sanitizeState` ou service worker.
- `cuidabem-desktop/app/` é uma cópia de `cuidabem-app/` com 3 extras: `icon.ico`, `cuidabem-offline/README.md` e `cuidabem-offline/cuidabem-original.html`.
- `cuidabem-desktop/node_modules/` tem ~105 MB e não deve entrar no Git.

## 4. Fluxo atual e problemas

Fluxo pretendido:
1. Editar `cuidabem-app/`.
2. Copiar para `cuidabem-desktop/app/` e gerar o instalador Electron.
3. Gerar o HTML único para APK em `cuidabem-novo/index.html`.
4. Zipar o HTML único.

Problemas encontrados:
- `cuidabem-desktop/sincronizar-app.ps1` aponta para `C:\Users\maike\Desktop\cuidabem-app`, caminho que não existe. Hoje a fonte está em `cuidabem\cuidabem-app`.
- Não existe script de build do single-file. O `cuidabem-novo/index.html` foi gerado manualmente/por ferramenta externa; não há como reproduzir o build.
- O `cuidabem-offline/README.md` cita uma pasta `cuidabem-alarme-nativo/` que não existe no projeto atual.
- Não há `.gitignore`, `README.md` raiz nem repositório Git local.
- O remote GitHub não é acessível deste ambiente (DNS indisponível), então não foi possível verificar se está vazio ou com histórico.

## 5. Estrutura proposta (minimalista, sem renomear caminhos usados)

```text
cuidabem/
├─ cuidabem-app/                  # FONTE CANÔNICA (PWA)
│  ├─ index.html
│  ├─ cuidabem_gest_o_de_cuidadores_domiciliares.html
│  ├─ manifest.webmanifest
│  ├─ sw.js
│  └─ cuidabem-offline/
├─ cuidabem-desktop/              # Electron
│  ├─ app/                        # gerado por scripts/sync-desktop.ps1 (ignorar no Git)
│  ├─ build/icon.ico
│  ├─ main.js
│  ├─ package.json
│  └─ ...
├─ cuidabem-novo/                 # artefato single-file para APK
│  └─ index.html                  # gerado por scripts/build-single-file.mjs
├─ scripts/
│  ├─ build-single-file.mjs       # fonte -> single-file
│  └─ sync-desktop.ps1            # fonte -> desktop/app
├─ dist/
│  └─ CuidaBem-APK-completo.zip   # release
├─ legacy/
│  ├─ cuidabem-novo-backup-27-11-2026/
│  ├─ cuidabem-novo-backup-27-11-2026.zip
│  ├─ cuidabem-original-apk/      # duplicata exata, mantida por segurança
│  └─ cuidabem-original.html      # snapshot antigo
├─ README.md
└─ .gitignore
```

Por que não renomear `cuidabem-app` para `app` e `cuidabem-desktop` para `desktop` agora: os caminhos atuais podem estar em atalhos, configs do builder de APK e no fluxo do usuário. A consolidação segura é manter os nomes e apenas remover duplicatas/legado.

## 6. Ações propostas

### Fase 1 — mover duplicatas e legado (reversível)
- Criar `legacy/` e `dist/`.
- Mover para `legacy/`:
  - `cuidabem-novo-backup-27-11-2026/`
  - `cuidabem-novo-backup-27-11-2026.zip`
  - `cuidabem-original-apk/`
  - `cuidabem-desktop/app/cuidabem-offline/cuidabem-original.html`
- Mover `CuidaBem-APK-completo.zip` para `dist/`.
- Não mover `cuidabem-app/`, `cuidabem-desktop/` nem `cuidabem-novo/index.html`: são os caminhos usados no fluxo atual.

### Fase 2 — scripts e documentação
- Corrigir `cuidabem-desktop/sincronizar-app.ps1` para usar caminho relativo (`..\cuidabem-app`).
- Adicionar `scripts/sync-desktop.ps1` (ou manter o script dentro do desktop, corrigido).
- Adicionar `scripts/build-single-file.mjs` para gerar `cuidabem-novo/index.html` a partir de `cuidabem-app/index.html`, embutindo CSS/JS/fontes/imagens e removendo o manifest.
- Atualizar `cuidabem-desktop/package.json` para sincronizar antes de `start` e `dist:win`.
- Criar `README.md` raiz e `.gitignore` (`node_modules`, `desktop/dist`, `desktop/app` gerado, logs).
- Atualizar o `cuidabem-offline/README.md` removendo referências à pasta `cuidabem-alarme-nativo/`.

### Fase 3 — Git e publicação (depois)
- `git init`, commit inicial, `remote add origin https://github.com/MaikelDev83/cuidabem.git`.
- Push quando a rede/GitHub estiver disponível.
- Decidir se `cuidabem-novo/index.html` (3,45 MB) entra no Git ou é gerado no build; recomendação: gerar e não versionar, mantendo o ZIP de release em `dist/`.
- Decidir se `legacy/` fica no repositório ou fora dele; recomendação: manter fora do Git (ou usar uma tag/release) para não inflar o repo.

## 7. Cuidados

- **Não renomear/mover o `index.html` publicado** sem exportar backup dos dados: o app usa `localStorage` (`cuidabem_app_v2`) e a origem do `file://`/PWA pode mudar. A consolidação mantém os caminhos atuais justamente por isso.
- O build single-file precisa ser validado no WebView/APK antes de substituir o artefato atual; a validação local em Chromium não cobre plugins nativos de alarme.
- O `cuidabem-desktop/app/` é gerado; se for ignorado no Git, o build do Electron deve rodar o sync antes de empacotar.

## 8. O que foi validado nesta auditoria

- Hashes SHA-256 de todos os HTMLs e do entry do ZIP.
- Igualdade do script principal entre `cuidabem-app` e `cuidabem-novo` após normalizar assets embutidos.
- Presença das 11 data URIs e dos 5 scripts inline no single-file.
- Presença das funções do `alarm-native.js` no single-file.
- Comparação de `cuidabem-desktop/app` com `cuidabem-app` (somente 3 arquivos extras).
- Identificação da versão antiga (`cuidabem-novo-v1`) e do snapshot `cuidabem-original.html`.

## 9. O que não foi validado

- Execução do app no navegador/WebView/APK.
- Build do Electron (`npm run dist:win`).
- Service worker/PWA install.
- Migração de dados reais de `localStorage`.
- Acesso ao remote GitHub (DNS indisponível neste ambiente).

## 10. Execução da consolidação (2026-12-17)

Fases 1 e 2 executadas (sem deletar nada e sem renomear os caminhos atuais):

- `legacy/` criado com `cuidabem-novo-backup-27-11-2026/`, `cuidabem-novo-backup-27-11-2026.zip`, `cuidabem-original-apk/` e `cuidabem-original.html`.
- `dist/CuidaBem-APK-completo.zip` movido para `dist/`.
- `cuidabem-desktop/sincronizar-app.ps1` corrigido: usa caminho relativo (`..\cuidabem-app`), recria `app/cuidabem-offline/` e copia `build/icon.ico`; validado via `npm run sync`.
- `cuidabem-desktop/package.json`: scripts `sync`, `start` (sincroniza antes de abrir) e `dist:win` (sincroniza antes de empacotar).
- `cuidabem-desktop/gerar-icone.js`: aceita imagem por argumento ou `build/icon-source.(png|jpg)`; não depende mais de `C:\Users\maike\Desktop\cuidabem.jpg`.
- `cuidabem-app/cuidabem-offline/README.md` criado/atualizado (sem a pasta inexistente `cuidabem-alarme-nativo/` e sem `cuidabem-original.html`); o sync o replica para `cuidabem-desktop/app/`.
- `scripts/build-single-file.mjs` criado. **Revalidação:** gerou `cuidabem-novo/index.html` byte a byte idêntico ao build histórico (3.451.282 bytes, SHA-256 `394e9b087a77...`), confirmando que o single-file é reproduzível a partir de `cuidabem-app/`.
- `README.md` e `.gitignore` criados na raiz.
- `cuidabem-desktop/app/` verificado após o sync: igual a `cuidabem-app/` + `icon.ico`.

Pendências: `git init`/push (GitHub inacessível), validação do single-file no APK/WebView e build do Electron (`npm run dist:win`).

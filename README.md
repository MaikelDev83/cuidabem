# CuidaBem

Aplicativo de gestão clínica domiciliar: pacientes, medicamentos/estoque, sinais vitais, rotina, plantão, financeiro, ficha em PDF, alarmes e backup/importação. Os dados ficam apenas no dispositivo (`localStorage`).

## Estrutura

```text
cuidabem/
├─ cuidabem-app/          # FONTE CANÔNICA (PWA offline)
│  ├─ index.html
│  ├─ cuidabem_gest_o_de_cuidadores_domiciliares.html
│  ├─ manifest.webmanifest
│  ├─ sw.js
│  └─ cuidabem-offline/   # assets locais (Tailwind, Phosphor, Inter, html2pdf, alarmes)
├─ cuidabem-desktop/      # wrapper Electron (tray + alarmes)
│  ├─ app/                # GERADO por sincronizar-app.ps1 (não versionar)
│  ├─ build/icon.ico
│  ├─ main.js
│  ├─ sincronizar-app.ps1
│  └─ package.json
├─ cuidabem-novo/         # artefato single-file para APK/WebView (GERADO)
│  └─ index.html
├─ scripts/
│  └─ build-single-file.mjs
├─ dist/                  # release local (ZIP do APK) — não versionado
├─ legacy/                # versões antigas/duplicatas — não versionado
├─ CONSOLIDACAO.md        # laudo da auditoria de versões
├─ README.md
└─ .gitignore
```

## Fluxo de trabalho

Edite sempre `cuidabem-app/`. Depois:

### PWA / navegador

Abra `cuidabem-app/index.html` (ou sirva a pasta por HTTPS para instalar como PWA).
Ao alterar arquivos em `cuidabem-offline/` ou o HTML, aumente `CACHE_NAME` em `cuidabem-app/sw.js` para invalidar o cache do service worker.

### Desktop (Electron)

```powershell
cd cuidabem-desktop
npm install          # apenas na primeira vez
npm start            # sincroniza cuidabem-app/ -> app/ e abre o Electron
npm run dist:win     # sincroniza e gera o instalador NSIS em dist/
```

- `npm run sync` apenas copia a fonte para `cuidabem-desktop/app/`.
- O script de sync usa caminho relativo (`..\cuidabem-app`), então o projeto pode ficar em qualquer pasta.
- O ícone pode ser regenerado com `node gerar-icone.js <imagem>`.

### Single-file / APK

```powershell
node scripts/build-single-file.mjs
```

Gera `cuidabem-novo/index.html` com CSS, fontes, Tailwind, html2pdf, `alarm-native.js` e imagens embutidos. O build é determinístico: a partir da fonte atual gera exatamente o SHA-256 `394e9b087a77...` (mesmo arquivo do ZIP em `dist/`).

Para atualizar o ZIP de release, compacte o `cuidabem-novo/index.html` gerado como `dist/CuidaBem-APK-completo.zip`.

> O single-file precisa ser validado no WebView/APK antes de substituir o artefato publicado; a validação em navegador não cobre os plugins nativos de alarme.

## Dados e privacidade

- Chaves de `localStorage`: `cuidabem_app_v2` (dados), `cuidabem_privacy_ack_v1` (aviso de privacidade) e `cuidabem_native_alarm_*` (alarmes nativos).
- Nada é enviado para servidor. Limpar os dados do navegador apaga os registros; use Exportar/Importar para backup.
- Não renomeie/mova a pasta publicada sem exportar backup: a origem (`file://` ou URL) faz parte do armazenamento local.

## Versões antigas

`legacy/` guarda a versão anterior (`cuidabem-novo-backup-27-11-2026`, chave `cuidabem-novo-v1`), a duplicata exata do build atual (`cuidabem-original-apk`) e um snapshot antigo (`cuidabem-original.html`). Detalhes em `CONSOLIDACAO.md`.

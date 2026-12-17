# CuidaBem — modo offline

## Estrutura

Mantenha esta estrutura de pastas:

```text
cuidabem-app/                        (fonte canônica — manter os arquivos juntos)
├─ index.html
├─ cuidabem_gest_o_de_cuidadores_domiciliares.html
├─ sw.js
├─ manifest.webmanifest
└─ cuidabem-offline/
   ├─ vendor/            (Tailwind, Phosphor, Inter, html2pdf)
   ├─ icon.svg
   ├─ avatar-placeholder.svg
   ├─ alarm-native.js    (módulo de alarmes nativos/notificações)
   └─ README.md
```

Os caminhos dentro dos arquivos são relativos a `cuidabem-app/`. Se mover o HTML, o `sw.js` ou o `manifest.webmanifest` para outro lugar, as referências `./cuidabem-offline/...` deixam de funcionar.

## Como usar

1. Abra o HTML no navegador (duplo clique funciona).
2. Na **primeira vez com internet**, deixe a página carregar por completo: o service worker baixa e guarda todos os arquivos locais.
3. Depois disso, a página abre e funciona mesmo sem internet.
4. Para instalar como app no celular, sirva a pasta por HTTPS (ex.: GitHub Pages, Vercel) e use “Adicionar à tela inicial”. Em `file://` o PWA não é instalável, mas o app e o offline continuam funcionando.

## Dados e privacidade

- Tudo fica no `localStorage` deste navegador/dispositivo. Não há envio para nuvem.
- Limpar dados do navegador apaga os registros. Use **Exportar** (ícone de seta para fora no topo) para salvar um JSON.
- **Importar** substitui os dados atuais e pede confirmação antes.
- O aviso de privacidade aparece uma vez e pode ser confirmado com “Entendi”.

## Alarmes

- Os horários aceitos são `HH:MM` (24h) ou `SOS`. Exemplo: `08:00, 20:30, SOS`.
- O alarme toca som e abre um modal. Se o navegador permitir notificações, também aparece notificação do sistema.
- Em segundo plano, o service worker não consegue disparar alarmes sozinho de forma confiável: **mantenha a aba aberta** para os horários funcionarem.
- Para alarme com app fechado, use o build single-file/APK com o `alarm-native.js` embutido (Capacitor Local Notifications no projeto nativo) ou o app desktop (Electron), que mantém o processo vivo na bandeja.

## Atualizações

Depois de editar o HTML ou qualquer arquivo dentro de `cuidabem-offline/`:

1. Abra `sw.js`.
2. Aumente o número em `CACHE_NAME` (ex.: `cuidabem-v12` → `cuidabem-v13`).
3. Recarregue a página duas vezes: a primeira instala o novo cache, a segunda já serve a versão nova.

Isso evita que o navegador continue usando uma versão antiga guardada em cache.

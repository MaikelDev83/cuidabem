// Converte uma imagem em build/icon.ico (vários tamanhos).
// Uso: node gerar-icone.js [caminho-da-imagem]
// Padrão: build/icon-source.jpg (ou .png) dentro desta pasta.
const sharp = require('sharp');
const pngToIco = require('png-to-ico').default;
const path = require('node:path');
const fs = require('node:fs/promises');

const padrao = ['build/icon-source.png', 'build/icon-source.jpg']
  .map((rel) => path.join(__dirname, rel))
  .find((abs) => require('node:fs').existsSync(abs));
const origem = process.argv[2] || padrao;
const destino = path.join(__dirname, 'build', 'icon.ico');
const tamanhos = [16, 24, 32, 48, 64, 128, 256];

if (!origem) {
  console.error('Informe a imagem: node gerar-icone.js <caminho-da-imagem>');
  process.exit(1);
}

(async () => {
  await fs.mkdir(path.dirname(destino), { recursive: true });

  const pngs = [];
  for (const size of tamanhos) {
    const png = await sharp(origem)
      .resize(size, size, { fit: 'cover', position: 'centre' })
      .png()
      .toBuffer();
    pngs.push(png);
  }

  const ico = await pngToIco(pngs);
  await fs.writeFile(destino, ico);
  console.log(`Ícone gerado: ${destino} (${ico.length} bytes)`);
})().catch((err) => {
  console.error('Falha ao gerar ícone:', err);
  process.exit(1);
});

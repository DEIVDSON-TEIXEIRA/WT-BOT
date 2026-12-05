import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { log, logTitulo } from '../utils/logger.js';

export default async function buttonHandler(client) {
  const buttonsPath = path.resolve('./buttons');
  const buttonFiles = fs.readdirSync(buttonsPath).filter(file => file.endsWith('.js'));

  for (const file of buttonFiles) {
    try {
      const buttonPath = path.resolve(buttonsPath, file);
      const buttonModule = await import(pathToFileURL(buttonPath));
      const button = buttonModule.default;

      if (!button?.customId || !button?.execute) {
        log(`⚠️ Botão ignorado: "${file}" não exporta 'customId' ou 'execute'.`);
        continue;
      }

      client.buttons.set(button.customId, button);
      //log(`✅ Botão carregado: ${button.customId}`);
    } catch (err) {
      log(`❌ Erro ao carregar botão "${file}":`, err);
    }
  }

  logTitulo(`🎛️ ${buttonFiles.length} botão(ões) lido(s).`);
}

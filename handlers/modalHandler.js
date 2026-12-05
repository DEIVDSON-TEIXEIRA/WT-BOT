import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { log, logTitulo } from '../utils/logger.js';

export default async function loadModals(client) {
  const modalsPath = path.resolve('./modals');
  const modalFiles = fs.readdirSync(modalsPath).filter(file => file.endsWith('.js'));

  for (const file of modalFiles) {
    try {
      const modalPath = path.resolve(modalsPath, file);
      const modalModule = await import(pathToFileURL(modalPath));
      const modal = modalModule.default;

      if (!modal?.customId || !modal?.execute) {
        log(`⚠️ Modal ignorado: ${file} não exporta 'customId' ou 'execute'.`);
        continue;
      }

      client.modals.set(modal.customId, modal);
      //log(`✅ Modal carregado: ${modal.customId}`);
    } catch (err) {
      log(`❌ Erro ao carregar modal "${file}":`, err);
    }
  }

  logTitulo(`📝 ${modalFiles.length} modal(is) lido(s).`);
}

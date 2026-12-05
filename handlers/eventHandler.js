import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { log, logTitulo } from '../utils/logger.js';

export default async function loadEvents(client) {
  const eventsPath = path.resolve('./events');
  const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

  for (const file of eventFiles) {
    try {
      const eventPath = path.resolve(eventsPath, file);
      const eventModule = await import(pathToFileURL(eventPath));
      const event = eventModule.default;

      if (!event || !event.name || !event.execute) {
        log(`⚠️ Evento ignorado: "${file}" não exporta 'name' ou 'execute'.`);
        continue;
      }

      if (event.once) {
        client.once(event.name, (...args) => Promise.resolve(event.execute(...args, client)).catch(err => log(`❌ Erro executando evento "${file}": ${err?.stack || err}`)));
      } else {
        client.on(event.name, (...args) => Promise.resolve(event.execute(...args, client)).catch(err => log(`❌ Erro executando evento "${file}": ${err?.stack || err}`)));
      }

      //log(`✅ Evento carregado: ${event.name}`);
    } catch (err) {
      log(`❌ Erro ao carregar evento "${file}": ${err?.stack || err?.message || err}`);
    }
  }

  logTitulo(`📡 ${eventFiles.length} evento(s) lido(s).`);
}

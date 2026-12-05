import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { log, logTitulo } from '../utils/logger.js';

export default async function loadCommands(client) {
  const commandsPath = path.resolve('./commands');
  const files = fs.readdirSync(commandsPath, { withFileTypes: true });
  const commandFiles = [];

  for (const entry of files) {
    if (entry.isFile() && entry.name.endsWith('.js')) commandFiles.push(path.join(commandsPath, entry.name));
    if (entry.isDirectory()) {
      for (const file of fs.readdirSync(path.join(commandsPath, entry.name))) {
        if (file.endsWith('.js')) commandFiles.push(path.join(commandsPath, entry.name, file));
      }
    }
  }

  let loaded = 0;
  for (const filePath of commandFiles) {
    const file = path.basename(filePath);
    try {
      const module = await import(pathToFileURL(filePath).href);
      const command = module.default ?? module;
      const data = command?.data;
      const execute = command?.execute;

      if (!data || typeof execute !== 'function') {
        log(`⚠️ Comando ignorado: "${file}" não exporta data/execute.`);
        continue;
      }

      const name = data.name;
      if (client.commands.has(name)) {
        log(`⚠️ Comando duplicado ignorado: /${name} (${file}).`);
        continue;
      }

      client.commands.set(name, { ...command, data, execute });
      loaded++;
    } catch (err) {
      log(`❌ Erro ao carregar comando "${file}": ${err?.stack || err?.message || err}`);
    }
  }

  logTitulo(`📦 ${loaded} comando(s) carregado(s).`);
}

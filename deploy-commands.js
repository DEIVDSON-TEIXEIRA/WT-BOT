import dotenv from 'dotenv';
import { REST, Routes } from 'discord.js';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

dotenv.config();

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId || !guildId) {
  console.error('❌ Faltando DISCORD_TOKEN, CLIENT_ID ou GUILD_ID no .env');
  process.exit(1);
}

async function loadCommands() {
  const commandsPath = path.resolve('./commands');
  const files = fs.readdirSync(commandsPath, { withFileTypes: true });
  const commands = [];
  const names = new Map();

  for (const entry of files) {
    const paths = entry.isFile()
      ? [path.join(commandsPath, entry.name)]
      : fs.readdirSync(path.join(commandsPath, entry.name))
          .filter(f => f.endsWith('.js'))
          .map(f => path.join(commandsPath, entry.name, f));

    for (const filePath of paths) {
      if (!filePath.endsWith('.js')) continue;
      try {
        const module = await import(pathToFileURL(filePath).href);
        const command = module.default ?? module;
        if (!command?.data || typeof command.execute !== 'function') {
          console.warn(`⚠️ Ignorado: ${filePath} não possui data/execute.`);
          continue;
        }

        const json = command.data.toJSON();
        const name = json.name;

        if (names.has(name)) {
          console.error(`❌ COMANDO DUPLICADO: /${name}`);
          console.error(`   Arquivo: ${names.get(name)}`);
          console.error(`   Arquivo: ${filePath}`);
          throw new Error(`Comando duplicado: /${name}`);
        }

        names.set(name, filePath);
        commands.push(json);
        console.log(`✅ Carregado comando: ${name}`);
      } catch (err) {
        console.error(`❌ Erro ao importar comando ${filePath}:`, err?.stack || err);
        process.exitCode = 1;
      }
    }
  }

  return commands;
}

async function deployCommands(commands) {
  const rest = new REST({ version: '10' }).setToken(token);
  console.log(`🔁 Atualizando comandos no servidor ${guildId}...`);

  await rest.put(
    Routes.applicationGuildCommands(clientId, guildId),
    { body: commands }
  );

  console.log(`✅ ${commands.length} comando(s) registrado(s) com sucesso!`);
}

const commands = await loadCommands();

if (process.exitCode) {
  console.error('❌ Deploy cancelado devido a erro de carregamento.');
  process.exit(1);
}
if (!commands.length) {
  console.error('❌ Nenhum comando carregado.');
  process.exit(1);
}

try {
  await deployCommands(commands);
} catch (error) {
  console.error('❌ Erro ao registrar comandos:', error?.stack || error);
  process.exit(1);
}

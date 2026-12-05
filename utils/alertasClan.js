import fs from 'node:fs/promises';
import path from 'node:path';
import { ChannelType } from 'discord.js';

const FILE = path.resolve('./data/alertasClan.json');
const TIME_ZONE = 'America/Sao_Paulo';
const CHECK_MS = 20_000;
const MAX_TIMES = 10;

let timer = null;
let configs = {};
let loaded = false;

async function ensureFile() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  try {
    await fs.access(FILE);
  } catch {
    await fs.writeFile(FILE, '{}', 'utf8');
  }
}

async function load() {
  await ensureFile();
  try {
    const raw = await fs.readFile(FILE, 'utf8');
    configs = raw.trim() ? JSON.parse(raw) : {};
    if (!configs || typeof configs !== 'object' || Array.isArray(configs)) configs = {};
  } catch (error) {
    console.error('❌ Erro ao carregar alertas do clã:', error);
    configs = {};
  }
  loaded = true;
  return configs;
}

async function save() {
  await ensureFile();
  const temp = `${FILE}.tmp`;
  await fs.writeFile(temp, JSON.stringify(configs, null, 2), 'utf8');
  await fs.rename(temp, FILE);
}

export function parseTimes(value) {
  const parts = String(value || '')
    .split(/[;,\n]+/)
    .map(v => v.trim())
    .filter(Boolean);

  const unique = [...new Set(parts)];
  if (!unique.length) throw new Error('Informe pelo menos um horário.');
  if (unique.length > MAX_TIMES) throw new Error(`Informe no máximo ${MAX_TIMES} horários.`);

  const invalid = unique.filter(time => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time));
  if (invalid.length) throw new Error(`Horário inválido: ${invalid[0]}. Use HH:MM, por exemplo 19:30.`);

  return unique.sort();
}

export function normalizeChannelId(value) {
  const text = String(value || '').trim();
  const mention = text.match(/^<#(\d+)>$/);
  return mention ? mention[1] : text;
}

export async function getConfig(guildId) {
  if (!loaded) await load();
  return configs[guildId] ?? null;
}

export async function setConfig(guildId, config) {
  if (!loaded) await load();
  configs[guildId] = {
    ...config,
    guildId,
    updatedAt: new Date().toISOString(),
  };
  await save();
  return configs[guildId];
}

export async function removeConfig(guildId) {
  if (!loaded) await load();
  delete configs[guildId];
  await save();
}

function saoPauloParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  const parts = Object.fromEntries(formatter.formatToParts(date).map(p => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

async function sendAlert(client, guildId, config, date, time) {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return false;

  const channel = guild.channels.cache.get(config.channelId)
    ?? await guild.channels.fetch(config.channelId).catch(() => null);

  if (!channel || channel.type !== ChannelType.GuildText) {
    console.error(`⚠️ Alerta de clã: canal inválido ou não encontrado em ${guild.name}.`);
    return false;
  }

  if (!channel.isTextBased() || !channel.permissionsFor(client.user)?.has(['ViewChannel', 'SendMessages'])) {
    console.error(`⚠️ Alerta de clã: sem permissão para enviar em #${channel.name} (${guild.name}).`);
    return false;
  }

  const mention = config.mentionRoleId ? `<@&${config.mentionRoleId}>\n` : '';
  await channel.send({
    content: `${mention}${config.message}`,
    allowedMentions: { parse: config.mentionRoleId ? ['roles'] : [] },
  });
  config.sent = { date, time };
  config.lastSentAt = new Date().toISOString();
  await save();
  return true;
}

async function tick(client) {
  if (!loaded) await load();
  const { date, time } = saoPauloParts();

  for (const [guildId, config] of Object.entries(configs)) {
    if (!config?.enabled || !Array.isArray(config.times) || !config.times.includes(time)) continue;
    if (config.sent?.date === date && config.sent?.time === time) continue;

    try {
      const sent = await sendAlert(client, guildId, config, date, time);
      if (sent) console.log(`🔔 Alerta de batalha enviado: ${guildId} às ${time}.`);
    } catch (error) {
      console.error(`❌ Erro ao enviar alerta de batalha (${guildId} ${time}):`, error?.stack || error);
    }
  }
}

export async function iniciarAlertasClan(client) {
  await load();
  if (timer) clearInterval(timer);
  timer = setInterval(() => tick(client), CHECK_MS);
  await tick(client);
  console.log(`🔔 Alertas de batalha: ${Object.keys(configs).length} configuração(ões) carregada(s).`);
}

export function formatConfig(config) {
  if (!config) return 'Nenhuma configuração salva.';
  return [
    `Status: **${config.enabled ? '🟢 Ativo' : '⏸️ Desativado'}**`,
    `Canal: <#${config.channelId}>`,
    `Horários: ${config.times.map(t => `\`${t}\``).join(', ')}`,
    `Menção: ${config.mentionRoleId ? `<@&${config.mentionRoleId}>` : 'Nenhuma'}`,
    `Último envio: ${config.lastSentAt ? new Date(config.lastSentAt).toLocaleString('pt-BR') : 'Nenhum'}`,
  ].join('\n');
}

export { MAX_TIMES, TIME_ZONE };

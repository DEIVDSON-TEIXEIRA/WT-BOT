import fs from 'fs/promises';
import path from 'path';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

import recrutamentoConfig from '../config/recrutamento.js';
import { log, logLinha } from './logger.js';

const dataPath = path.resolve('./data/saveData.json');
const configPath = path.resolve('./config.json');
const suggestionsPath = path.resolve('./data/vinculos.json');

async function readConfig() {
  const raw = await fs.readFile(configPath, 'utf8');
  return JSON.parse(raw);
}

const AUTO_THRESHOLD = 70;
const STRONG_THRESHOLD = 90;

function normalize(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);

  for (let i = 1; i <= a.length; i++) {
    const current = [i];

    for (let j = 1; j <= b.length; j++) {
      const insert = current[j - 1] + 1;
      const remove = prev[j] + 1;
      const replace = prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current[j] = Math.min(insert, remove, replace);
    }

    for (let j = 0; j < current.length; j++) prev[j] = current[j];
  }

  return prev[b.length];
}

function similarity(a, b) {
  const x = normalize(a);
  const y = normalize(b);

  if (!x || !y) return 0;
  if (x === y) return 100;

  if (x.length >= 4 && y.includes(x)) return 94;
  if (y.length >= 4 && x.includes(y)) return 94;

  const distance = levenshtein(x, y);
  const maxLength = Math.max(x.length, y.length);
  if (!maxLength) return 0;

  let score = Math.round((1 - distance / maxLength) * 100);

  // Pequenas diferenças de sufixo/prefixo são comuns em nicknames.
  if (x.length >= 5 && y.length >= 5) {
    const prefix = x.slice(0, Math.min(6, x.length));
    if (y.startsWith(prefix)) score = Math.max(score, 88);
  }

  return Math.max(0, Math.min(100, score));
}

async function readClan() {
  const raw = await fs.readFile(dataPath, 'utf8');
  return JSON.parse(raw);
}

async function writeClan(data) {
  await fs.writeFile(dataPath, JSON.stringify(data, null, 2), 'utf8');
}

async function readSuggestions() {
  try {
    const raw = await fs.readFile(suggestionsPath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { suggestions: [] };
  }
}

async function writeSuggestions(data) {
  await fs.writeFile(suggestionsPath, JSON.stringify(data, null, 2), 'utf8');
}

function isLinked(member) {
  return Boolean(member?.tag || member?.discordtag);
}

function isDiscordAlreadyLinked(clanData, discordId) {
  return clanData.members.some(m =>
    m.tag === `<@${discordId}>` ||
    String(m.discordId || '') === String(discordId)
  );
}

function makeSuggestionId(nickname, discordId) {
  const raw = `${nickname}|${discordId}`.toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${(hash >>> 0).toString(36)}${String(discordId).slice(-4)}`;
}

function getDiscordNames(member) {
  return [
    member.user?.username,
    member.user?.globalName,
    member.nickname,
    member.displayName,
  ].filter(Boolean);
}

export function findBestDiscordCandidates(clanMember, discordMembers, clanData, limit = 3) {
  const candidates = [];

  for (const discordMember of discordMembers.values()) {
    if (discordMember.user?.bot) continue;
    if (isDiscordAlreadyLinked(clanData, discordMember.id)) continue;

    const names = getDiscordNames(discordMember);
    const score = Math.max(...names.map(name => similarity(clanMember.nickname, name)), 0);

    if (score >= AUTO_THRESHOLD) {
      candidates.push({
        discordId: discordMember.id,
        username: discordMember.user.username,
        globalName: discordMember.user.globalName || '',
        nickname: discordMember.nickname || discordMember.displayName || '',
        score,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, limit);
}

export async function procurarMembrosNaoVinculados(guild) {
  const clanData = await readClan();
  // Não faça fetch() de todos os membros aqui: em servidores maiores o Discord
  // pode não entregar o chunk a tempo e dispara GuildMembersTimeout.
  // O cache é alimentado pelo Gateway (GuildMembers intent).
  const discordMembers = guild.members.cache;

  const result = [];

  for (const member of clanData.members || []) {
    if (isLinked(member)) continue;

    const candidates = findBestDiscordCandidates(member, discordMembers, clanData);

    result.push({
      clanMember: member,
      candidates,
      strongMatch: candidates[0]?.score >= STRONG_THRESHOLD,
    });
  }

  return result;
}

function confidenceLabel(score) {
  if (score >= 95) return '🟢 Muito alta';
  if (score >= 90) return '🟢 Alta';
  if (score >= 80) return '🟡 Boa';
  return '🟠 Possível';
}

function buildSuggestionEmbed(item, candidate) {
  const member = item.clanMember;

  return new EmbedBuilder()
    .setColor(candidate.score >= STRONG_THRESHOLD ? 0x2ecc71 : 0xf1c40f)
    .setTitle('🔗 Sugestão de vínculo encontrada')
    .setDescription([
      `🎮 **War Thunder:** ${member.nickname}`,
      `👤 **Discord:** <@${candidate.discordId}>`,
      `🏷️ **Usuário:** ${candidate.username}`,
      `📊 **Confiança:** ${candidate.score}% — ${confidenceLabel(candidate.score)}`,
      '',
      `🎖️ **Cargo no clã:** ${member.role}`,
      `🏆 **Rating:** ${member.rating}`,
      `🔥 **Atividade:** ${member.activity}`,
      `📅 **Entrada:** ${member.joinedAt}`,
    ].join('\n'))
    .setFooter({ text: 'OMSF • Sistema automático de vínculos' })
    .setTimestamp();
}

export async function sincronizarSugestoesVinculo(client) {
  try {
    const config = await readConfig();
    const guild = client.guilds.cache.first();
    if (!guild) return { unlinked: 0, suggestions: 0, sent: 0 };

    const results = await procurarMembrosNaoVinculados(guild);
    const storage = await readSuggestions();
    const now = new Date().toISOString();
    let sent = 0;

    const logChannelId = config.canais?.logVinculo || config.canais?.logInatividade;
    const logChannel = client.channels.cache.get(logChannelId);

    for (const item of results) {
      const candidate = item.candidates[0];
      if (!candidate) continue;

      const existing = storage.suggestions.find(s =>
        s.nickname === item.clanMember.nickname &&
        s.discordId === candidate.discordId
      );

      if (existing) continue;

      const suggestion = {
        id: makeSuggestionId(item.clanMember.nickname, candidate.discordId),
        nickname: item.clanMember.nickname,
        discordId: candidate.discordId,
        score: candidate.score,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };

      storage.suggestions.push(suggestion);

      if (logChannel?.isTextBased()) {
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`vinculo_aprovar_${suggestion.id}`)
            .setLabel('Vincular')
            .setEmoji('🔗')
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId(`vinculo_ignorar_${suggestion.id}`)
            .setLabel('Ignorar')
            .setEmoji('❌')
            .setStyle(ButtonStyle.Secondary),
        );

        await logChannel.send({
          embeds: [buildSuggestionEmbed(item, candidate)],
          components: [row],
        }).catch(error => log(`⚠️ Falha ao enviar sugestão de vínculo: ${error.message}`));

        sent++;
      }
    }

    await writeSuggestions(storage);

    logLinha();
    log(`🔎 Vínculos: ${results.length} membro(s) não vinculado(s), ${results.filter(r => r.candidates.length).length} com possível correspondência, ${sent} nova(s) sugestão(ões).`);

    return {
      unlinked: results.length,
      suggestions: results.filter(r => r.candidates.length).length,
      sent,
      results,
    };
  } catch (error) {
    log(`❌ Erro no sistema automático de vínculos: ${error.message || error}`);
    return { unlinked: 0, suggestions: 0, sent: 0, results: [] };
  }
}

export async function aprovarSugestaoVinculo(interaction, suggestionId, client) {
  const config = await readConfig();
  const storage = await readSuggestions();
  const suggestion = storage.suggestions.find(s => s.id === suggestionId);

  if (!suggestion || suggestion.status !== 'pending') {
    return { ok: false, message: '❌ Esta sugestão não existe ou já foi processada.' };
  }

  const clanData = await readClan();
  const member = clanData.members.find(m => m.nickname === suggestion.nickname);

  if (!member) {
    suggestion.status = 'invalid';
    suggestion.updatedAt = new Date().toISOString();
    await writeSuggestions(storage);
    return { ok: false, message: '❌ O membro do War Thunder não está mais no banco de dados.' };
  }

  if (isLinked(member)) {
    suggestion.status = 'already_linked';
    suggestion.updatedAt = new Date().toISOString();
    await writeSuggestions(storage);
    return { ok: false, message: `⚠️ **${member.nickname}** já está vinculado.` };
  }

  const conflict = clanData.members.find(m => m.tag === `<@${suggestion.discordId}>`);
  if (conflict) {
    suggestion.status = 'conflict';
    suggestion.updatedAt = new Date().toISOString();
    await writeSuggestions(storage);
    return { ok: false, message: `🚨 Este Discord já está vinculado ao membro **${conflict.nickname}**.` };
  }

  const discordMember = await interaction.guild.members.fetch(suggestion.discordId).catch(() => null);
  if (!discordMember) {
    return { ok: false, message: '❌ O membro do Discord não está mais no servidor.' };
  }

  member.tag = `<@${discordMember.id}>`;
  member.discordtag = discordMember.user.tag;
  member.discordId = discordMember.id;

  await writeClan(clanData);

  const cargoId = config.cargos?.membro || recrutamentoConfig.cargoMembro;
  const cargo = interaction.guild.roles.cache.get(cargoId);
  if (cargo && !discordMember.roles.cache.has(cargo.id)) {
    await discordMember.roles.add(cargo, `Vínculo OMSF aprovado pela staff: ${interaction.user.tag}`).catch(error => {
      log(`⚠️ Não foi possível atribuir cargo ao vínculo ${member.nickname}: ${error.message}`);
    });
  }

  suggestion.status = 'linked';
  suggestion.updatedAt = new Date().toISOString();
  suggestion.approvedBy = interaction.user.id;
  await writeSuggestions(storage);

  log(`🔗 ${interaction.user.tag} aprovou vínculo: ${member.nickname} ↔ ${discordMember.user.tag}`);

  return {
    ok: true,
    message: `✅ Vínculo realizado com sucesso!\n\n🎮 **${member.nickname}** ↔ <@${discordMember.id}>`,
    member,
  };
}

export async function ignorarSugestaoVinculo(suggestionId, userId) {
  const storage = await readSuggestions();
  const suggestion = storage.suggestions.find(s => s.id === suggestionId);

  if (!suggestion || suggestion.status !== 'pending') {
    return { ok: false, message: '❌ Esta sugestão não existe ou já foi processada.' };
  }

  suggestion.status = 'ignored';
  suggestion.updatedAt = new Date().toISOString();
  suggestion.ignoredBy = userId;
  await writeSuggestions(storage);

  return { ok: true, message: '✅ Sugestão ignorada.' };
}

export async function getVinculoResumo(guild) {
  const clanData = await readClan();
  // Usa o cache local; esta função é chamada por botões e não deve bloquear
  // esperando o download de todos os membros do servidor.
  const storage = await readSuggestions();

  const unlinked = clanData.members.filter(m => !isLinked(m));
  const pending = storage.suggestions.filter(s => s.status === 'pending');

  return {
    total: clanData.members.length,
    linked: clanData.members.length - unlinked.length,
    unlinked: unlinked.length,
    pending: pending.length,
  };
}

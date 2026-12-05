import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import config from '../config/recrutamento.js';
import { syncClanDatabase } from '../utils/membros.js';
import { atualizarDadosClan } from '../utils/atualizarClan.js';
import { procurarMembrosNaoVinculados, getVinculoResumo, sincronizarSugestoesVinculo } from '../utils/vinculos.js';
import { getConfig as getAlertaConfig } from '../utils/alertasClan.js';

const SAVE = path.resolve('./data/saveData.json');
const staff = i => i.member?.roles?.cache?.has(config.cargoStaff) || i.member?.permissions?.has(PermissionFlagsBits.Administrator);
const readClan = async () => JSON.parse(await fs.readFile(SAVE, 'utf8'));

function panelButtons() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('clan_atualizar').setLabel('Atualizar').setEmoji('🔄').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('clan_sync').setLabel('Sincronizar banco').setEmoji('💾').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('clan_status').setLabel('Status').setEmoji('📋').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('clan_alertas').setLabel('Alertas de batalha').setEmoji('🔔').setStyle(ButtonStyle.Primary),
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('clan_naovinculados').setLabel('Não vinculados').setEmoji('🔎').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('clan_hierarquia').setLabel('Hierarquia').setEmoji('🎖️').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('clan_atividade').setLabel('Atividade').setEmoji('🔥').setStyle(ButtonStyle.Secondary),
    ),
  ];
}

function buildPanel(data) {
  const members = data.members ?? [];
  const linked = members.filter(m => m.tag || m.discordId || m.discordtag).length;
  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(`🔰 Central Administrativa • ${data.clanName ?? 'OMSF'}`)
    .setDescription('Controle rápido do clã, banco e sistemas automáticos.')
    .addFields(
      { name: '📊 Clã', value: `👥 **${members.length}** membros\n🔗 **${linked}** vinculados\n🔴 **${members.length - linked}** não vinculados\n🏆 Rating: **${data.squadronRating ?? 0}**\n🔥 Atividade: **${data.totalActivity ?? 0}**`, inline: true },
      { name: '⚙️ Sistema', value: `💾 Banco: **${members.length ? 'OK' : 'VAZIO'}**\n🔄 Atualizado: **${data.updatedAt ? new Date(data.updatedAt).toLocaleString('pt-BR') : 'N/D'}**`, inline: true },
    )
    .setFooter({ text: 'OMSF • Central administrativa' })
    .setTimestamp();
  return { embeds: [embed], components: panelButtons() };
}

export default {
  customId: 'central_acoes',

  async execute(i, client) {
    if (!staff(i)) return i.reply({ content: '🚫 Apenas a Staff pode executar esta ação.', flags: MessageFlags.Ephemeral });

    try {
      switch (i.customId) {
        case 'clan_atualizar':
          await i.deferUpdate();
          await atualizarDadosClan();
          await syncClanDatabase();
          await i.editReply({ ...buildPanel(await readClan()), content: null });
          return i.followUp({ content: '✅ Dados do clã e banco atualizados com sucesso.', flags: MessageFlags.Ephemeral });

        case 'clan_alertas': {
          const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = await import('discord.js');
          const alerta = await getAlertaConfig(i.guildId);
          const modal = new ModalBuilder().setCustomId('clan_alerta_modal').setTitle('🔔 Alertas de Batalha • 1/2');
          const message = new TextInputBuilder()
            .setCustomId('mensagem')
            .setLabel('Mensagem do alerta')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('⚔️ Atenção OMSF!\nBatalha de clã começando em breve!')
            .setMaxLength(4000)
            .setRequired(true);
          if (alerta?.message) message.setValue(alerta.message);
          modal.addComponents(new ActionRowBuilder().addComponents(message));
          return i.showModal(modal);
        }

        case 'clan_sync':
        case 'admin_sync':
          await i.deferReply({ flags: MessageFlags.Ephemeral });
          const sync = await syncClanDatabase();
          return i.editReply(`💾 Banco sincronizado: **${sync.total}** membros (${sync.created} novos, ${sync.updated} atualizados).`);

        case 'clan_status':
        case 'admin_status': {
          const data = await readClan();
          const resumo = await getVinculoResumo(i.guild);
          return i.reply({
            flags: MessageFlags.Ephemeral,
            embeds: [new EmbedBuilder().setColor(0x5865f2).setTitle('📋 Status do sistema').addFields(
              { name: '🎮 Clã', value: `Membros: **${resumo.total}**\nVinculados: **${resumo.linked}**\nNão vinculados: **${resumo.unlinked}**`, inline: true },
              { name: '🔗 Vínculos', value: `Pendentes: **${resumo.pending}**\nCache Discord: **${i.guild.members.cache.size}/${i.guild.memberCount}**`, inline: true },
              { name: '🕐 Atualização', value: data.updatedAt ? new Date(data.updatedAt).toLocaleString('pt-BR') : 'Não informado' },
            )],
          });
        }

        case 'clan_naovinculados':
        case 'admin_naovinculados': {
          await i.deferReply({ flags: MessageFlags.Ephemeral });
          const [results, resumo] = await Promise.all([
            procurarMembrosNaoVinculados(i.guild),
            getVinculoResumo(i.guild),
          ]);
          const withCandidates = results.filter(x => x.candidates?.length);
          const lines = withCandidates.slice(0, 15).map((x, n) => `${n + 1}. **${x.clanMember.nickname}** → <@${x.candidates[0].discordId}> (${x.candidates[0].score}%)`);
          const embed = new EmbedBuilder().setTitle('🔎 Não vinculados').setColor(0x3498db).setDescription([
            `👥 Clã: **${resumo.total}**`,
            `🔗 Vinculados: **${resumo.linked}**`,
            `🔴 Não vinculados: **${resumo.unlinked}**`,
            `🟢 Correspondências: **${withCandidates.length}**`,
            `📡 Cache Discord usado: **${i.guild.members.cache.size}/${i.guild.memberCount}**`,
            '',
            lines.join('\n') || 'Nenhuma correspondência encontrada.',
            '',
            withCandidates.length > 15 ? `... e mais ${withCandidates.length - 15}.` : '',
          ].filter(Boolean).join('\n'));
          const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('vinculos_atualizar').setLabel('Procurar novamente').setEmoji('🔄').setStyle(ButtonStyle.Primary));
          return i.editReply({ embeds: [embed], components: [row] });
        }

        case 'clan_hierarquia':
        case 'clan_atividade': {
          const data = await readClan();
          let members = [...(data.members ?? [])];
          if (i.customId === 'clan_atividade') members.sort((a, b) => (b.activity ?? 0) - (a.activity ?? 0));
          else members = members.filter(m => ['Comandante', 'Vice-Comandante', 'Oficial', 'Sargento'].includes(m.role));
          const title = i.customId === 'clan_atividade' ? '🔥 Atividade' : '🎖️ Hierarquia';
          const text = members.slice(0, 25).map((m, n) => `${n + 1}. **${m.nickname}** — ${i.customId === 'clan_atividade' ? `🔥 ${m.activity ?? 0}` : m.role}`).join('\n') || 'Nenhum resultado.';
          return i.reply({ flags: MessageFlags.Ephemeral, embeds: [new EmbedBuilder().setTitle(title).setColor(0x3498db).setDescription(text)] });
        }

        case 'vinculos_atualizar': {
          await i.deferReply({ flags: MessageFlags.Ephemeral });
          const result = await sincronizarSugestoesVinculo(client);
          return i.editReply(`🔎 Busca concluída. **${result.unlinked}** não vinculado(s), **${result.suggestions}** possível(is) correspondência(s), **${result.sent}** nova(s) sugestão(ões).`);
        }

        default:
          return i.reply({ content: '⚠️ Esta ação não está disponível.', flags: MessageFlags.Ephemeral });
      }
    } catch (error) {
      console.error('❌ Erro na central administrativa:', error);
      if (i.deferred) return i.editReply(`❌ Falha na operação: ${error.message || error}`);
      if (!i.replied && !i.deferred) return i.reply({ content: `❌ Falha na operação: ${error.message || error}`, flags: MessageFlags.Ephemeral });
    }
  },
};

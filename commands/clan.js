import {
  SlashCommandBuilder,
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

const SAVE = path.resolve('./data/saveData.json');

function isStaff(interaction) {
  return interaction.member?.roles?.cache?.has(config.cargoStaff)
    || interaction.member?.permissions?.has(PermissionFlagsBits.Administrator);
}

function linkedMember(member) {
  return Boolean(member?.tag || member?.discordId || member?.discordtag);
}

async function readClan() {
  return JSON.parse(await fs.readFile(SAVE, 'utf8'));
}

function buildPanel(data) {
  const members = data.members ?? [];
  const linked = members.filter(linkedMember).length;
  const unlinked = members.length - linked;

  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(`🔰 Central Administrativa • ${data.clanName ?? 'OMSF'}`)
    .setDescription('Controle rápido do clã, banco e sistemas automáticos.')
    .addFields(
      {
        name: '📊 Clã',
        value: [
          `👥 Membros: **${members.length}**`,
          `🔗 Vinculados: **${linked}**`,
          `🔴 Não vinculados: **${unlinked}**`,
          `🏆 Rating: **${data.squadronRating ?? 0}**`,
          `🔥 Atividade: **${data.totalActivity ?? 0}**`,
        ].join('\n'),
        inline: true,
      },
      {
        name: '⚙️ Sistema',
        value: [
          `💾 Banco: **${members.length ? 'OK' : 'VAZIO'}**`,
          `🔄 Última atualização: **${data.updatedAt ? new Date(data.updatedAt).toLocaleString('pt-BR') : 'N/D'}**`,
          `🤖 Cache Discord: **${data.guildMemberCount ?? 'automático'}**`,
        ].join('\n'),
        inline: true,
      },
    )
    .setFooter({ text: 'OMSF • Central administrativa' })
    .setTimestamp();

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('clan_atualizar').setLabel('Atualizar').setEmoji('🔄').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('clan_sync').setLabel('Sincronizar banco').setEmoji('💾').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('clan_status').setLabel('Status').setEmoji('📋').setStyle(ButtonStyle.Secondary),
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('clan_naovinculados').setLabel('Não vinculados').setEmoji('🔎').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('clan_hierarquia').setLabel('Hierarquia').setEmoji('🎖️').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('clan_atividade').setLabel('Atividade').setEmoji('🔥').setStyle(ButtonStyle.Secondary),
  );

  return { embeds: [embed], components: [row1, row2] };
}

export default {
  data: new SlashCommandBuilder()
    .setName('clan')
    .setDescription('Central administrativa do clã.'),

  async execute(interaction) {
    if (!isStaff(interaction)) {
      return interaction.reply({
        content: '🚫 Apenas a Staff pode usar esta central.',
        flags: MessageFlags.Ephemeral,
      });
    }

    try {
      const data = await readClan();
      return interaction.reply({ ...buildPanel(data) });
    } catch (error) {
      return interaction.reply({
        content: `❌ Banco do clã indisponível: ${error.message || error}`,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

import {
  ActionRowBuilder,
  ButtonBuilder,
  RoleSelectMenuBuilder,
  ButtonStyle,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';
import config from '../config/recrutamento.js';
import { getConfig, setConfig, parseTimes } from '../utils/alertasClan.js';

const drafts = new Map();
const DRAFT_TTL = 10 * 60 * 1000;

function isStaff(interaction) {
  return interaction.member?.roles?.cache?.has(config.cargoStaff)
    || interaction.member?.permissions?.has(PermissionFlagsBits.Administrator);
}

function cleanupDrafts() {
  const now = Date.now();
  for (const [key, draft] of drafts) {
    if (now - draft.createdAt > DRAFT_TTL) drafts.delete(key);
  }
}

function errorReply(interaction, message) {
  return interaction.reply({ content: `❌ ${message}`, flags: MessageFlags.Ephemeral });
}

export default {
  customId: 'clan_alerta_modal',

  async execute(interaction) {
    cleanupDrafts();

    if (!isStaff(interaction)) return errorReply(interaction, 'Apenas a Staff pode configurar os alertas.');

    const message = interaction.fields.getTextInputValue('mensagem')?.trim();
    if (!message) return errorReply(interaction, 'A mensagem não pode ficar vazia.');

    drafts.set(interaction.user.id, {
      message,
      channelId: interaction.channelId,
      guildId: interaction.guildId,
      mentionRoleId: null,
      createdAt: Date.now(),
    });

    const roleSelect = new RoleSelectMenuBuilder()
      .setCustomId('clan_alerta_mencao')
      .setPlaceholder('Selecione um cargo para mencionar (opcional)')
      .setMinValues(0)
      .setMaxValues(1);

    return interaction.reply({
      flags: MessageFlags.Ephemeral,
      content: [
        '✅ **Etapa 1 concluída.**',
        '',
        '📢 **Quem deve ser mencionado?**',
        'Selecione um cargo abaixo ou deixe sem seleção.',
        '',
        'Depois clique em **Continuar • Horários**.',
      ].join('\n'),
      components: [
        new ActionRowBuilder().addComponents(roleSelect),
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('clan_alerta_etapa_2')
            .setLabel('Continuar • Horários')
            .setEmoji('🕐')
            .setStyle(ButtonStyle.Primary),
        ),
      ],
    });
  },
};

export { drafts, isStaff };

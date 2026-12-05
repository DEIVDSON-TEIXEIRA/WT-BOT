import {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';
import config from '../config/recrutamento.js';
import { getConfig, parseTimes } from '../utils/alertasClan.js';
import { drafts } from '../modals/clanAlertaModal.js';

function isStaff(i) {
  return i.member?.roles?.cache?.has(config.cargoStaff) || i.member?.permissions?.has(PermissionFlagsBits.Administrator);
}

export default {
  customId: 'clan_alerta_etapa_2',
  async execute(i) {
    if (!isStaff(i)) return i.reply({ content: '🚫 Apenas a Staff pode configurar os alertas.', flags: MessageFlags.Ephemeral });

    const draft = drafts.get(i.user.id);
    if (!draft || draft.guildId !== i.guildId) {
      return i.reply({ content: '⚠️ Essa configuração expirou. Abra **Alertas de batalha** na Central novamente.', flags: MessageFlags.Ephemeral });
    }

    const existing = await getConfig(i.guildId);
    if (!draft.mentionRoleId && existing?.mentionRoleId) draft.mentionRoleId = existing.mentionRoleId;
    const modal = new ModalBuilder().setCustomId('clan_alerta_horarios').setTitle('🔔 Alertas de Batalha • 2/2');
    const times = new TextInputBuilder()
      .setCustomId('horarios')
      .setLabel('Horários dos disparos')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('19:00, 19:30, 20:00')
      .setMaxLength(100)
      .setRequired(true);
    if (existing?.times?.length) times.setValue(existing.times.join(', '));
    modal.addComponents(new ActionRowBuilder().addComponents(times));
    return i.showModal(modal);
  },
};

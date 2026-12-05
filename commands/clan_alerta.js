import { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';
import config from '../config/recrutamento.js';

function isStaff(i) {
  return i.member?.roles?.cache?.has(config.cargoStaff) || i.member?.permissions?.has(PermissionFlagsBits.Administrator);
}

export default {
  data: new SlashCommandBuilder().setName('clan_alerta').setDescription('Configura os alertas automáticos de batalha de clã.'),
  async execute(i) {
    if (!isStaff(i)) return i.reply({ content: '🚫 Apenas a Staff pode configurar os alertas.', flags: MessageFlags.Ephemeral });
    const modal = new ModalBuilder().setCustomId('clan_alerta_modal').setTitle('🔔 Alertas de Batalha • 1/2');
    const message = new TextInputBuilder().setCustomId('mensagem').setLabel('Mensagem do alerta').setStyle(TextInputStyle.Paragraph).setPlaceholder('⚔️ Atenção OMSF!\nBatalha de clã começando em breve!').setMaxLength(4000).setRequired(true);
    modal.addComponents(new ActionRowBuilder().addComponents(message));
    return i.showModal(modal);
  },
};

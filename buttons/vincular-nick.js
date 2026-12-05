import {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js';

import { log, logLinha } from '../utils/logger.js';

export default {
  customId: 'vincular_nick',

  async execute(interaction) {
    try {
      const modal = new ModalBuilder()
        .setCustomId('recrutamento_modal_1')
        .setTitle('OMSF • Recrutamento 1/3');

      // ============================================================
      // IDADE
      // ============================================================

      const idade = new TextInputBuilder()
        .setCustomId('idade')
        .setLabel('Sua idade')
        .setPlaceholder('Ex: 18')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(3);

      // ============================================================
      // NICK
      // ============================================================

      const nick = new TextInputBuilder()
        .setCustomId('nick')
        .setLabel('Nick exato no War Thunder')
        .setPlaceholder('Digite seu nickname')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(100);

      // ============================================================
      // NAÇÃO
      // ============================================================

      const nacao = new TextInputBuilder()
        .setCustomId('nacao')
        .setLabel('Qual nação você joga?')
        .setPlaceholder('Ex: Alemanha, EUA, Rússia/URSS...')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(100);

      // ============================================================
      // VEÍCULOS
      // ============================================================

      const veiculos = new TextInputBuilder()
        .setCustomId('veiculos')
        .setLabel('Quais veículos você joga?')
        .setPlaceholder('Ex: Tanque Médio, Caça, AA...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMaxLength(500);

      // ============================================================
      // TIER
      // ============================================================

      const tier = new TextInputBuilder()
        .setCustomId('tier')
        .setLabel('Qual seu Tier atual?')
        .setPlaceholder('Baixo / Mid / High')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(50);

      modal.addComponents(
        new ActionRowBuilder().addComponents(idade),
        new ActionRowBuilder().addComponents(nick),
        new ActionRowBuilder().addComponents(nacao),
        new ActionRowBuilder().addComponents(veiculos),
        new ActionRowBuilder().addComponents(tier)
      );

      await interaction.showModal(modal);

      log(
        `📨 Recrutamento etapa 1 iniciado por ${interaction.user.tag} (${interaction.user.id})`
      );

    } catch (error) {
      logLinha();

      log(
        `❌ Erro ao exibir modal de recrutamento: ${
          error.message || error
        }`
      );
    }
  }
};
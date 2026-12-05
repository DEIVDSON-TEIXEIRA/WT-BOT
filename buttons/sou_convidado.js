import {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js';

import { log, logLinha } from '../utils/logger.js';

export default {

  customId: 'sou_convidado',

  async execute(interaction) {

    try {

      // ============================================================
      // MODAL
      // ============================================================

      const modal = new ModalBuilder()

        .setCustomId('amigos_modal')

        .setTitle('OMSF • Solicitação de Amigo');


      // ============================================================
      // NOME DO AMIGO
      // ============================================================

      const amigo = new TextInputBuilder()

        .setCustomId('amigo')

        .setLabel('De quem você é amigo?')

        .setPlaceholder(
          'Informe o nome ou nick do membro da OMSF'
        )

        .setStyle(TextInputStyle.Short)

        .setRequired(true)

        .setMaxLength(100);


      // ============================================================
      // COMO CONHECEU
      // ============================================================

      const relacionamento = new TextInputBuilder()

        .setCustomId('relacionamento')

        .setLabel('Como vocês se conhecem?')

        .setPlaceholder(
          'Ex: amigo da vida real, amigo do jogo...'
        )

        .setStyle(TextInputStyle.Paragraph)

        .setRequired(true)

        .setMaxLength(500);


      // ============================================================
      // INFORMAÇÃO ADICIONAL
      // ============================================================

      const observacao = new TextInputBuilder()

        .setCustomId('observacao')

        .setLabel('Alguma informação adicional?')

        .setPlaceholder(
          'Opcional'
        )

        .setStyle(TextInputStyle.Paragraph)

        .setRequired(false)

        .setMaxLength(500);


      // ============================================================
      // COMPONENTES
      // ============================================================

      modal.addComponents(

        new ActionRowBuilder()
          .addComponents(amigo),

        new ActionRowBuilder()
          .addComponents(relacionamento),

        new ActionRowBuilder()
          .addComponents(observacao)

      );


      // ============================================================
      // MOSTRAR MODAL
      // ============================================================

      await interaction.showModal(modal);


      log(
        `📨 Solicitação de AMIGO iniciada por ${interaction.user.tag} (${interaction.user.id})`
      );

    } catch (error) {

      logLinha();

      log(
        `❌ Erro ao abrir solicitação de amigo: ${
          error?.message || error
        }`
      );

    }

  }

};
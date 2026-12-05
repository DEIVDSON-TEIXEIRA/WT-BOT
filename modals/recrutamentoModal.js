import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  ModalBuilder,
  PermissionFlagsBits,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js';

import config from '../config/recrutamento.js';

import {
  log,
  logLinha
} from '../utils/logger.js';

import { recordForm } from '../utils/membros.js';

// ============================================================
// MEMÓRIA TEMPORÁRIA DOS FORMULÁRIOS
// ============================================================

const recrutamentos = new Map();


// ============================================================
// PEGAR VALOR
// ============================================================

function valor(interaction, id) {

  return (
    interaction.fields
      .getTextInputValue(id)
      ?.trim() || 'Não informado'
  );

}


// ============================================================
// CRIAR MODAL 2
// ============================================================

function criarModal2() {

  const modal = new ModalBuilder()
    .setCustomId('recrutamento_modal_2')
    .setTitle('OMSF • Recrutamento 2/3');


  const conheceu = new TextInputBuilder()
    .setCustomId('conheceu')
    .setLabel('Onde conheceu nosso esquadrão?')
    .setPlaceholder('Amigo / Jogo / Redes Sociais')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(100);


  const solicitou = new TextInputBuilder()
    .setCustomId('solicitou')
    .setLabel('Já solicitou entrada no esquadrão?')
    .setPlaceholder('Sim ou Não')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(20);


  const competitivo = new TextInputBuilder()
    .setCustomId('competitivo')
    .setLabel('Tem interesse no competitivo?')
    .setPlaceholder('Sim ou Não')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(20);


  const batalhas = new TextInputBuilder()
    .setCustomId('batalhas')
    .setLabel('Tem interesse em batalhas de clã?')
    .setPlaceholder('Sim ou Não')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(20);


  const disponibilidade = new TextInputBuilder()
    .setCustomId('disponibilidade')
    .setLabel('Períodos disponíveis para jogar')
    .setPlaceholder('Manhã / Tarde / Noite / Madrugada')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(150);


  modal.addComponents(

    new ActionRowBuilder()
      .addComponents(conheceu),

    new ActionRowBuilder()
      .addComponents(solicitou),

    new ActionRowBuilder()
      .addComponents(competitivo),

    new ActionRowBuilder()
      .addComponents(batalhas),

    new ActionRowBuilder()
      .addComponents(disponibilidade)

  );


  return modal;
}


// ============================================================
// CRIAR MODAL 3
// ============================================================

function criarModal3() {

  const modal = new ModalBuilder()
    .setCustomId('recrutamento_modal_3')
    .setTitle('OMSF • Recrutamento 3/3');


  const experiencia = new TextInputBuilder()
    .setCustomId('experiencia')
    .setLabel('Experiência em jogos competitivos?')
    .setPlaceholder('Sim ou Não')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(20);


  const criticas = new TextInputBuilder()
    .setCustomId('criticas')
    .setLabel('Aceita críticas construtivas?')
    .setPlaceholder('Sim ou Não')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(20);


  const treinos = new TextInputBuilder()
    .setCustomId('treinos')
    .setLabel('Participaria de treinos/reuniões?')
    .setPlaceholder('Sim ou Não')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(20);


  const objetivo = new TextInputBuilder()
    .setCustomId('objetivo')
    .setLabel('O que você busca no clã?')
    .setPlaceholder('Opcional')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false)
    .setMaxLength(500);


  const observacao = new TextInputBuilder()
    .setCustomId('observacao')
    .setLabel('Alguma informação adicional?')
    .setPlaceholder('Opcional')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false)
    .setMaxLength(500);


  modal.addComponents(

    new ActionRowBuilder()
      .addComponents(experiencia),

    new ActionRowBuilder()
      .addComponents(criticas),

    new ActionRowBuilder()
      .addComponents(treinos),

    new ActionRowBuilder()
      .addComponents(objetivo),

    new ActionRowBuilder()
      .addComponents(observacao)

  );


  return modal;
}


// ============================================================
// BOTÃO CONTINUAR
// ============================================================

function botaoContinuar(etapa) {

  return new ActionRowBuilder()
    .addComponents(

      new ButtonBuilder()
        .setCustomId(
          `recrutamento_continuar_${etapa}_${Date.now()}`
        )
        .setLabel('CONTINUAR')
        .setEmoji('➡️')
        .setStyle(ButtonStyle.Primary)

    );
}


// ============================================================
// EXPORT
// ============================================================

export default {

  customId: 'recrutamento_modal',

  async execute(interaction) {

    try {

      // ==========================================================
      // ETAPA 1
      // ==========================================================

      if (
        interaction.customId ===
        'recrutamento_modal_1'
      ) {

        recrutamentos.set(
          interaction.user.id,
          {

            userId:
              interaction.user.id,

            username:
              interaction.user.username,

            idade:
              valor(interaction, 'idade'),

            nick:
              valor(interaction, 'nick'),

            nacao:
              valor(interaction, 'nacao'),

            veiculos:
              valor(interaction, 'veiculos'),

            tier:
              valor(interaction, 'tier')

          }
        );


        await interaction.reply({

          content:
            '✅ **Etapa 1/3 concluída!**\n\n' +
            'Clique em **CONTINUAR** para preencher a segunda parte do recrutamento.',

          components: [
            botaoContinuar(2)
          ],

          flags:
            MessageFlags.Ephemeral

        });

        return;
      }


      // ==========================================================
      // ETAPA 2
      // ==========================================================

      if (
        interaction.customId ===
        'recrutamento_modal_2'
      ) {

        const dados =
          recrutamentos.get(
            interaction.user.id
          );


        if (!dados) {

          return interaction.reply({

            content:
              '❌ Seu formulário expirou. Clique novamente em **RECRUTAR**.',

            flags:
              MessageFlags.Ephemeral

          });
        }


        dados.conheceu =
          valor(
            interaction,
            'conheceu'
          );

        dados.solicitou =
          valor(
            interaction,
            'solicitou'
          );

        dados.competitivo =
          valor(
            interaction,
            'competitivo'
          );

        dados.batalhas =
          valor(
            interaction,
            'batalhas'
          );

        dados.disponibilidade =
          valor(
            interaction,
            'disponibilidade'
          );


        await interaction.reply({

          content:
            '✅ **Etapa 2/3 concluída!**\n\n' +
            'Clique em **CONTINUAR** para finalizar o recrutamento.',

          components: [
            botaoContinuar(3)
          ],

          flags:
            MessageFlags.Ephemeral

        });

        return;
      }


      // ==========================================================
      // ETAPA 3
      // ==========================================================

      if (
        interaction.customId ===
        'recrutamento_modal_3'
      ) {

        const dados =
          recrutamentos.get(
            interaction.user.id
          );


        if (!dados) {

          return interaction.reply({

            content:
              '❌ Seu formulário expirou. Clique novamente em **RECRUTAR**.',

            flags:
              MessageFlags.Ephemeral

          });
        }


        dados.experiencia =
          valor(
            interaction,
            'experiencia'
          );

        dados.criticas =
          valor(
            interaction,
            'criticas'
          );

        dados.treinos =
          valor(
            interaction,
            'treinos'
          );

        dados.objetivo =
          valor(
            interaction,
            'objetivo'
          );

        dados.observacao =
          valor(
            interaction,
            'observacao'
          );


        // ========================================================
        // VERIFICA CATEGORIA
        // ========================================================

        const categoria =
          interaction.guild.channels.cache.get(
            config.categoriaTickets
          );


        if (!categoria) {

          return interaction.reply({

            content:
              '❌ A categoria de tickets não foi encontrada.',

            flags:
              MessageFlags.Ephemeral

          });
        }


        // ========================================================
        // VERIFICA TICKET EXISTENTE
        // ========================================================

        const existente =
          interaction.guild.channels.cache.find(

            channel =>

              channel.type ===
                ChannelType.GuildText &&

              channel.topic ===
                `recrutamento:${interaction.user.id}`

          );


        if (existente) {

          recrutamentos.delete(
            interaction.user.id
          );


          return interaction.reply({

            content:
              `❌ Você já possui um recrutamento aberto em ${existente}.`,

            flags:
              MessageFlags.Ephemeral

          });
        }


        // ========================================================
        // PERMISSÕES
        // ========================================================

        const permissoes = [

          {

            id:
              interaction.guild.id,

            deny: [
              PermissionFlagsBits.ViewChannel
            ]

          },

          {

            id:
              interaction.user.id,

            allow: [

              PermissionFlagsBits.ViewChannel,

              PermissionFlagsBits.SendMessages,

              PermissionFlagsBits.ReadMessageHistory

            ]

          }

        ];


        if (
          config.cargoRecrutador
        ) {

          permissoes.push({

            id:
              config.cargoRecrutador,

            allow: [

              PermissionFlagsBits.ViewChannel,

              PermissionFlagsBits.SendMessages,

              PermissionFlagsBits.ReadMessageHistory,

              PermissionFlagsBits.ManageMessages

            ]

          });

        }


        // ========================================================
        // NOME DO TICKET
        // ========================================================

        const nomeTicket =

          `recrutamento-${interaction.user.username}`

            .toLowerCase()

            .replace(
              /[^a-z0-9-_]/g,
              '-'
            )

            .slice(0, 90);


        // ========================================================
        // CRIA TICKET
        // ========================================================

        const ticket =

          await interaction.guild.channels.create({

            name:
              nomeTicket,

            type:
              ChannelType.GuildText,

            parent:
              config.categoriaTickets,

            topic:
              `recrutamento:${interaction.user.id}`,

            permissionOverwrites:
              permissoes

          });


        // ========================================================
        // EMBED DO FORMULÁRIO
        // ========================================================

        const embed =
          new EmbedBuilder()

            .setColor(0xe74c3c)

            .setTitle(
              '🎖️ RECRUTAMENTO OMSF'
            )

            .setDescription(

              `Novo formulário de recrutamento recebido.\n\n` +

              `👤 **Candidato:** <@${interaction.user.id}>\n` +

              `🎮 **Nick:** \`${dados.nick}\``

            )

            .addFields(

              {

                name:
                  '👤 INFORMAÇÕES PESSOAIS',

                value:

                  `**Idade:** ${dados.idade}\n` +

                  `**Nick:** ${dados.nick}\n` +

                  `**Nação:** ${dados.nacao}\n` +

                  `**Veículos:** ${dados.veiculos}\n` +

                  `**Tier:** ${dados.tier}`

              },

              {

                name:
                  '🎯 INTERESSE NO CLÃ',

                value:

                  `**Onde conheceu:** ${dados.conheceu}\n` +

                  `**Já solicitou entrada:** ${dados.solicitou}\n` +

                  `**Competitivo:** ${dados.competitivo}\n` +

                  `**Batalhas de clã:** ${dados.batalhas}\n` +

                  `**Disponibilidade:** ${dados.disponibilidade}`

              },

              {

                name:
                  '🏆 EXPERIÊNCIA',

                value:

                  `**Experiência competitiva:** ${dados.experiencia}\n` +

                  `**Aceita críticas:** ${dados.criticas}\n` +

                  `**Treinos/reuniões:** ${dados.treinos}`

              },

              {

                name:
                  '📝 INFORMAÇÕES ADICIONAIS',

                value:

                  `**Objetivo:** ${dados.objetivo}\n` +

                  `**Observação:** ${dados.observacao}`

              }

            )

            .setFooter({

              text:
                'OMSF • Sistema de Recrutamento'

            })

            .setTimestamp();


        // ========================================================
        // BOTÕES
        // ========================================================

        const botoes =

          new ActionRowBuilder()

            .addComponents(

              new ButtonBuilder()

                .setCustomId(
                  `recrutamento_aprovar_${interaction.user.id}`
                )

                .setLabel(
                  'APROVAR'
                )

                .setEmoji('✅')

                .setStyle(
                  ButtonStyle.Success
                ),


              new ButtonBuilder()

                .setCustomId(
                  `recrutamento_reprovar_${interaction.user.id}`
                )

                .setLabel(
                  'REPROVAR'
                )

                .setEmoji('❌')

                .setStyle(
                  ButtonStyle.Danger
                ),


              new ButtonBuilder()

                .setCustomId(
                  `recrutamento_fechar_${interaction.user.id}`
                )

                .setLabel(
                  'FECHAR TICKET'
                )

                .setEmoji('🔒')

                .setStyle(
                  ButtonStyle.Secondary
                )

            );


        // ========================================================
        // ENVIA TICKET
        // ========================================================

        // Persiste o formulário completo antes de encerrar o fluxo.
        await recordForm({
          key: interaction.user.id,
          type: 'recrutamento',
          data: dados,
          result: 'PENDENTE',
          ticket: { id: ticket.id, name: ticket.name, topic: ticket.topic ?? null },
          discord: {
            id: interaction.user.id,
            username: interaction.user.username,
            displayName: interaction.member?.displayName ?? null,
            nickname: interaction.member?.nickname ?? null,
          },
        });

        await ticket.send({

          content:

            `<@${interaction.user.id}>` +

            (
              config.cargoRecrutador
                ? ` <@&${config.cargoRecrutador}>`
                : ''
            ),

          embeds: [
            embed
          ],

          components: [
            botoes
          ]

        });


        // ========================================================
        // RESPOSTA FINAL
        // ========================================================

        await interaction.reply({

          content:

            `✅ **Recrutamento enviado com sucesso!**\n\n` +

            `🎫 Ticket: ${ticket}\n` +

            `👮 Aguarde a análise da equipe.`,

          flags:
            MessageFlags.Ephemeral

        });


        recrutamentos.delete(
          interaction.user.id
        );


        log(
          `📋 Recrutamento criado: ${interaction.user.tag} → ${ticket.name}`
        );

      }

    } catch (error) {

      logLinha();

      log(
        `❌ Erro no sistema de recrutamento: ${
          error.stack || error
        }`
      );


      if (
        !interaction.replied &&
        !interaction.deferred
      ) {

        await interaction.reply({

          content:
            '❌ Ocorreu um erro ao processar seu recrutamento.',

          flags:
            MessageFlags.Ephemeral

        }).catch(() => {});

      }

    }

  }
};
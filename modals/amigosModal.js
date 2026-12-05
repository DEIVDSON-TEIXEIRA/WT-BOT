import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits
} from 'discord.js';

import config from '../config/recrutamento.js';

import {
  log,
  logLinha
} from '../utils/logger.js';

import { recordForm } from '../utils/membros.js';


// ============================================================
// EXPORT
// ============================================================

export default {

  customId: 'amigos_modal',

  async execute(interaction) {

    try {

      // ==========================================================
      // RECONHECE A INTERAÇÃO
      // ==========================================================

      await interaction.deferReply({

        flags:
          MessageFlags.Ephemeral

      });


      // ==========================================================
      // DADOS
      // ==========================================================

      const amigo =
        interaction.fields
          .getTextInputValue('amigo')
          ?.trim() || 'Não informado';


      const relacionamento =
        interaction.fields
          .getTextInputValue('relacionamento')
          ?.trim() || 'Não informado';


      const observacao =
        interaction.fields
          .getTextInputValue('observacao')
          ?.trim() || 'Não informado';


      // ==========================================================
      // VERIFICAR TICKET EXISTENTE
      // ==========================================================

      const ticketExistente =
        interaction.guild.channels.cache.find(

          channel =>

            channel.type ===
              ChannelType.GuildText &&

            channel.topic ===
              `amigo:${interaction.user.id}`

        );


      if (ticketExistente) {

        return interaction.editReply({

          content:

            `❌ Você já possui uma solicitação aberta em ${ticketExistente}.`

        });

      }


      // ==========================================================
      // CATEGORIA
      // ==========================================================

      const categoria =
        interaction.guild.channels.cache.get(
          config.categoriaTickets
        );


      if (!categoria) {

        return interaction.editReply({

          content:

            '❌ A categoria de tickets não foi encontrada.'

        });

      }


      // ==========================================================
      // PERMISSÕES
      // ==========================================================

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


      // ==========================================================
      // CARGO RESPONSÁVEL
      // ==========================================================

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


      // ==========================================================
      // NOME DO TICKET
      // ==========================================================

      const nomeSeguro =

        interaction.user.username

          .toLowerCase()

          .replace(
            /[^a-z0-9-_]/g,
            '-'
          )

          .replace(
            /-+/g,
            '-'
          )

          .slice(
            0,
            70
          );


      const nomeTicket =
        `amigo-${nomeSeguro}`;


      // ==========================================================
      // CRIAR TICKET
      // ==========================================================

      const ticket =

        await interaction.guild.channels.create({

          name:
            nomeTicket,

          type:
            ChannelType.GuildText,

          parent:
            config.categoriaTickets,

          topic:
            `amigo:${interaction.user.id}`,

          permissionOverwrites:
            permissoes

        });


      // Persiste a solicitação na ficha central e no saveData.json.
      await recordForm({
        key: interaction.user.id,
        type: 'amigo',
        data: { amigo, relacionamento, observacao },
        result: 'PENDENTE',
        ticket: { id: ticket.id, name: ticket.name, topic: ticket.topic ?? null },
        discord: {
          id: interaction.user.id,
          username: interaction.user.username,
          displayName: interaction.member?.displayName ?? null,
          nickname: interaction.member?.nickname ?? null,
        },
      });

      // ==========================================================
      // EMBED
      // ==========================================================

      const embed =

        new EmbedBuilder()

          .setColor(
            0x57f287
          )

          .setTitle(
            '🟢 SOLICITAÇÃO DE AMIGO — OMSF'
          )

          .setDescription(

            `Um membro solicitou o cargo **AMIGOS**.\n\n` +

            `👤 **Solicitante:** <@${interaction.user.id}>`

          )

          .addFields(

            {

              name:
                '🤝 De quem é amigo?',

              value:
                amigo,

              inline: false

            },

            {

              name:
                '💬 Como se conhecem?',

              value:
                relacionamento,

              inline: false

            },

            {

              name:
                '📝 Informação adicional',

              value:
                observacao,

              inline: false

            }

          )

          .setFooter({

            text:
              'OMSF • Solicitação de Amigos'

          })

          .setTimestamp();


      // ==========================================================
      // BOTÕES
      // ==========================================================

      const botoes =

        new ActionRowBuilder()

          .addComponents(

            new ButtonBuilder()

              .setCustomId(

                `amigo_aprovar_${interaction.user.id}`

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

                `amigo_reprovar_${interaction.user.id}`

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

                `amigo_fechar_${interaction.user.id}`

              )

              .setLabel(
                'FECHAR TICKET'
              )

              .setEmoji('🔒')

              .setStyle(
                ButtonStyle.Secondary
              )

          );


      // ==========================================================
      // ENVIAR TICKET
      // ==========================================================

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


      // ==========================================================
      // LOG
      // ==========================================================

      const canalLogs =
        interaction.guild.channels.cache.get(
          config.canalLogs
        );


      if (canalLogs) {

        const logEmbed =

          new EmbedBuilder()

            .setColor(
              0x57f287
            )

            .setTitle(
              '🟢 NOVA SOLICITAÇÃO DE AMIGO'
            )

            .setDescription(

              `Uma nova solicitação de cargo **AMIGOS** foi criada.\n\n` +

              `👤 **Solicitante:** <@${interaction.user.id}>\n` +

              `🎫 **Ticket:** ${ticket}`

            )

            .addFields(

              {

                name:
                  '🤝 Amigo informado',

                value:
                  amigo

              },

              {

                name:
                  '💬 Relação',

                value:
                  relacionamento

              },

              {

                name:
                  '📝 Observação',

                value:
                  observacao

              }

            )

            .setFooter({

              text:
                `Solicitação feita por ${interaction.user.tag}`

            })

            .setTimestamp();


        await canalLogs.send({

          embeds: [

            logEmbed

          ]

        });

      }


      // ==========================================================
      // RESPOSTA
      // ==========================================================

      await interaction.editReply({

        content:

          `🟢 **Solicitação enviada com sucesso!**\n\n` +

          `🎫 Seu ticket foi criado: ${ticket}\n\n` +

          `A equipe irá verificar sua solicitação e confirmar sua relação com o membro informado.\n\n` +

          `Aguarde a análise da equipe. 🤝`

      });


      log(

        `🟢 Solicitação de AMIGO criada: ${interaction.user.tag} → ${ticket.name}`

      );


    } catch (error) {

      logLinha();

      log(

        `❌ Erro na solicitação de amigo: ${
          error?.stack || error
        }`

      );


      try {

        if (
          interaction.deferred
        ) {

          await interaction.editReply({

            content:

              '❌ Ocorreu um erro ao criar sua solicitação de amigo.\n\n' +

              'Tente novamente mais tarde.'

          });

        }

        else if (
          !interaction.replied
        ) {

          await interaction.reply({

            content:

              '❌ Ocorreu um erro ao processar sua solicitação.',

            flags:
              MessageFlags.Ephemeral

          });

        }

      } catch {}

    }

  }

};
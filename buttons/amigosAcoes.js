import {
  EmbedBuilder,
  MessageFlags
} from 'discord.js';

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import {
  log,
  logLinha
} from '../utils/logger.js';

import { updateLatestFormResult, recordEvent } from '../utils/membros.js';


// ============================================================
// CONFIG
// ============================================================

const __filename =
  fileURLToPath(import.meta.url);

const __dirname =
  path.dirname(__filename);

const configPath =
  path.join(
    __dirname,
    '..',
    'config.json'
  );

const config =
  JSON.parse(
    fs.readFileSync(
      configPath,
      'utf-8'
    )
  );


// ============================================================
// EXPORT
// ============================================================

export default {

  customId: 'amigos_acoes',

  async execute(interaction) {

    try {

      // ==========================================================
      // VERIFICAR RECRUTADOR
      // ==========================================================

      const cargoRecrutador =
        config.cargos?.recrutador ||
        config.cargoRecrutador;


      if (
        cargoRecrutador &&
        !interaction.member.roles.cache.has(
          cargoRecrutador
        )
      ) {

        return interaction.reply({

          content:
            '❌ Você não possui permissão para analisar solicitações.',

          flags:
            MessageFlags.Ephemeral

        });

      }


      // ==========================================================
      // CUSTOM ID
      // ==========================================================

      const partes =
        interaction.customId.split('_');


      const acao =
        partes[1];


      const userId =
        partes[2];


      // ==========================================================
      // APROVAR
      // ==========================================================

      if (
        acao === 'aprovar'
      ) {

        const membro =

          await interaction.guild.members
            .fetch(userId)
            .catch(() => null);


        if (!membro) {

          return interaction.reply({

            content:
              '❌ O usuário não está mais no servidor.',

            flags:
              MessageFlags.Ephemeral

          });

        }


        await updateLatestFormResult({
          key: userId,
          type: 'amigo',
          result: 'APROVADO',
          responsible: interaction.user.id,
        }).catch(() => {});
        await recordEvent(userId, { type: 'amigo', action: 'aprovado', by: interaction.user.id }).catch(() => {});

        // --------------------------------------------------------
        // CARGO AMIGOS
        // --------------------------------------------------------

        const cargoId =
          config.cargos?.convidado;


        if (!cargoId) {

          return interaction.reply({

            content:
              '❌ O cargo de AMIGOS não está configurado no config.json.',

            flags:
              MessageFlags.Ephemeral

          });

        }


        const cargo =
          interaction.guild.roles.cache.get(
            cargoId
          );


        if (!cargo) {

          return interaction.reply({

            content:
              '❌ O cargo de AMIGOS não foi encontrado no servidor.',

            flags:
              MessageFlags.Ephemeral

          });

        }


        // --------------------------------------------------------
        // ADICIONAR CARGO
        // --------------------------------------------------------

        await membro.roles.add(

          cargo,

          `Solicitação AMIGOS aprovada por ${interaction.user.tag}`

        );


        // --------------------------------------------------------
        // MENSAGEM
        // --------------------------------------------------------

        await interaction.channel.send({

          embeds: [

            new EmbedBuilder()

              .setColor(
                0x57f287
              )

              .setTitle(
                '✅ SOLICITAÇÃO APROVADA'
              )

              .setDescription(

                `A solicitação de <@${userId}> foi aprovada.\n\n` +

                `🤝 O cargo ${cargo} foi concedido.`

              )

              .addFields(

                {

                  name:
                    '👤 Solicitante',

                  value:
                    `<@${userId}>`,

                  inline: true

                },

                {

                  name:
                    '👮 Responsável',

                  value:
                    `<@${interaction.user.id}>`,

                  inline: true

                }

              )

              .setTimestamp()

          ]

        });


        // --------------------------------------------------------
        // LOG
        // --------------------------------------------------------

        await enviarLog(

          interaction,

          userId,

          'APROVADO'

        );


        return interaction.reply({

          content:
            `✅ Solicitação aprovada. ${membro} recebeu o cargo ${cargo}.`,

          flags:
            MessageFlags.Ephemeral

        });

      }


      // ==========================================================
      // REPROVAR
      // ==========================================================

      if (
        acao === 'reprovar'
      ) {

        await interaction.channel.send({

          embeds: [

            new EmbedBuilder()

              .setColor(
                0xed4245
              )

              .setTitle(
                '❌ SOLICITAÇÃO REPROVADA'
              )

              .setDescription(

                `A solicitação de <@${userId}> foi reprovada pela equipe.`

              )

              .addFields(

                {

                  name:
                    '👤 Solicitante',

                  value:
                    `<@${userId}>`,

                  inline: true

                },

                {

                  name:
                    '👮 Responsável',

                  value:
                    `<@${interaction.user.id}>`,

                  inline: true

                }

              )

              .setTimestamp()

          ]

        });


        await updateLatestFormResult({
          key: userId,
          type: 'amigo',
          result: 'REPROVADO',
          responsible: interaction.user.id,
        }).catch(() => {});
        await recordEvent(userId, { type: 'amigo', action: 'reprovado', by: interaction.user.id }).catch(() => {});

        await enviarLog(

          interaction,

          userId,

          'REPROVADO'

        );


        return interaction.reply({

          content:
            '❌ Solicitação reprovada.',

          flags:
            MessageFlags.Ephemeral

        });

      }


      // ==========================================================
      // FECHAR
      // ==========================================================

      if (
        acao === 'fechar'
      ) {

        await interaction.reply({

          content:
            '🔒 Ticket será fechado em 5 segundos.'

        });


        await enviarLog(

          interaction,

          userId,

          'TICKET FECHADO'

        );


        setTimeout(

          async () => {

            await interaction.channel
              .delete(
                `Ticket de amigo fechado por ${interaction.user.tag}`
              )
              .catch(() => {});

          },

          5000

        );

      }

    } catch (error) {

      logLinha();

      log(

        `❌ Erro nas ações de AMIGOS: ${
          error?.stack || error
        }`

      );

    }

  }

};


// ============================================================
// LOG
// ============================================================

async function enviarLog(
  interaction,
  userId,
  resultado
) {

  try {

    const canalLogs =

      interaction.guild.channels.cache.get(

        config.canalLogs ||
        config.canais?.logs

      );


    if (!canalLogs) {

      return;

    }


    const embed =

      new EmbedBuilder()

        .setColor(

          resultado === 'APROVADO'

            ? 0x57f287

            : resultado === 'REPROVADO'

              ? 0xed4245

              : 0x5865f2

        )

        .setTitle(
          '📋 LOG — SOLICITAÇÃO AMIGOS'
        )

        .addFields(

          {

            name:
              '👤 Solicitante',

            value:
              `<@${userId}>`,

            inline: true

          },

          {

            name:
              '📊 Resultado',

            value:
              resultado,

            inline: true

          },

          {

            name:
              '👮 Responsável',

            value:
              `<@${interaction.user.id}>`,

            inline: true

          },

          {

            name:
              '🎫 Ticket',

            value:
              interaction.channel.name

          }

        )

        .setTimestamp();


    await canalLogs.send({

      embeds: [

        embed

      ]

    });

  } catch (error) {

    log(

      `❌ Erro ao enviar log de amigo: ${
        error?.message || error
      }`

    );

  }

}
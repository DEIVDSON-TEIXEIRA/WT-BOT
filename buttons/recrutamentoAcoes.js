import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags
} from 'discord.js';

import fs from 'fs';
import path from 'path';

import config from '../config/recrutamento.js';

import {
  log,
  logLinha
} from '../utils/logger.js';

import { updateLatestFormResult, recordEvent } from '../utils/membros.js';

const dataPath = path.resolve('./data/saveData.json');

export default {
  customId: 'recrutamento_acoes',

  async execute(interaction) {
    try {
      // ==========================================================
      // BOTÃO CONTINUAR
      // ==========================================================
      if (interaction.customId.startsWith('recrutamento_continuar_')) {
        const partes = interaction.customId.split('_');
        const etapa = partes[2];

        if (etapa === '2') {
          const {
            ActionRowBuilder,
            ModalBuilder,
            TextInputBuilder,
            TextInputStyle
          } = await import('discord.js');

          const formulario = new ModalBuilder()
            .setCustomId('recrutamento_modal_2')
            .setTitle('OMSF • Recrutamento 2/3');

          formulario.addComponents(
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('conheceu')
                .setLabel('Onde conheceu nosso esquadrão?')
                .setPlaceholder('Amigo / Jogo / Redes Sociais')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(100)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('solicitou')
                .setLabel('Já solicitou entrada no esquadrão?')
                .setPlaceholder('Sim ou Não')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(20)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('competitivo')
                .setLabel('Tem interesse no competitivo?')
                .setPlaceholder('Sim ou Não')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(20)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('batalhas')
                .setLabel('Tem interesse em batalhas de clã?')
                .setPlaceholder('Sim ou Não')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(20)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('disponibilidade')
                .setLabel('Períodos disponíveis para jogar')
                .setPlaceholder('Manhã / Tarde / Noite / Madrugada')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(150)
            )
          );

          await interaction.showModal(formulario);
          return;
        }

        if (etapa === '3') {
          const {
            ActionRowBuilder,
            ModalBuilder,
            TextInputBuilder,
            TextInputStyle
          } = await import('discord.js');

          const formulario = new ModalBuilder()
            .setCustomId('recrutamento_modal_3')
            .setTitle('OMSF • Recrutamento 3/3');

          formulario.addComponents(
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('experiencia')
                .setLabel('Experiência em jogos competitivos?')
                .setPlaceholder('Sim ou Não')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(20)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('criticas')
                .setLabel('Aceita críticas construtivas?')
                .setPlaceholder('Sim ou Não')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(20)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('treinos')
                .setLabel('Participaria de treinos/reuniões?')
                .setPlaceholder('Sim ou Não')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(20)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('objetivo')
                .setLabel('O que você busca no clã?')
                .setPlaceholder('Opcional')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(false)
                .setMaxLength(500)
            ),
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId('observacao')
                .setLabel('Alguma informação adicional?')
                .setPlaceholder('Opcional')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(false)
                .setMaxLength(500)
            )
          );

          await interaction.showModal(formulario);
          return;
        }
      }

      // ==========================================================
      // VERIFICA STAFF
      // ==========================================================
      const cargoStaff = config.cargoStaff || config.cargoRecrutador;

      if (
        cargoStaff &&
        !interaction.member?.roles?.cache?.has(cargoStaff)
      ) {
        return interaction.reply({
          content: '🚫 **Acesso negado.** Apenas a **Staff** pode utilizar estes botões.',
          flags: MessageFlags.Ephemeral
        });
      }

      // ==========================================================
      // PEGA AÇÃO
      // ==========================================================
      const partes = interaction.customId.split('_');
      const acao = partes[1];
      const userId = partes[2];

      // ==========================================================
      // APROVAR
      // ==========================================================
      if (acao === 'aprovar') {
        const membro = await interaction.guild.members
          .fetch(userId)
          .catch(() => null);

        if (!membro) {
          return interaction.reply({
            content: '❌ O candidato não está mais no servidor.',
            flags: MessageFlags.Ephemeral
          });
        }

        const cargo = interaction.guild.roles.cache.get(config.cargoMembro);

        if (!cargo) {
          return interaction.reply({
            content: '❌ Cargo de membro não encontrado.',
            flags: MessageFlags.Ephemeral
          });
        }

        const nick = extrairNickDoTicket(interaction);

        await membro.roles.add(
          cargo,
          `Recrutamento aprovado por ${interaction.user.tag}`
        );

        // ----------------------------------------------------------
        // TENTA VINCULAR AUTOMATICAMENTE
        // ----------------------------------------------------------
        let vinculo = {
          status: 'NÃO ENCONTRADO',
          membro: null
        };

        if (nick) {
          vinculo = await tentarVincularNick(nick, userId, interaction.user.tag);
        }

        await updateLatestFormResult({
          key: userId,
          type: 'recrutamento',
          result: 'APROVADO',
          responsible: interaction.user.id,
        }).catch(() => {});
        await recordEvent(userId, { type: 'recrutamento', action: 'aprovado', by: interaction.user.id }).catch(() => {});

        await interaction.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle('✅ RECRUTAMENTO APROVADO')
              .setDescription(
                `O candidato <@${userId}> foi aprovado no recrutamento.`
              )
              .addFields(
                {
                  name: '👤 Candidato',
                  value: `<@${userId}>`,
                  inline: true
                },
                {
                  name: '🎮 Nick',
                  value: nick ? `\`${nick}\`` : 'Não identificado',
                  inline: true
                },
                {
                  name: '👮 Responsável',
                  value: `<@${interaction.user.id}>`,
                  inline: true
                },
                {
                  name: '🎖️ Cargo',
                  value: `${cargo}`,
                  inline: true
                },
                {
                  name: '🔗 Vínculo',
                  value: formatarStatusVinculo(vinculo),
                  inline: true
                }
              )
              .setTimestamp()
          ]
        });

        await enviarLog(
          interaction,
          userId,
          'APROVADO',
          nick,
          vinculo
        );

        const mensagem = vinculo.status === 'VINCULADO'
          ? '✅ Candidato aprovado, cargo concedido e nick **vinculado automaticamente ao clã**.'
          : vinculo.status === 'JÁ VINCULADO'
            ? '⚠️ Candidato aprovado e cargo concedido. O nick já está vinculado a outro Discord.'
            : '✅ Candidato aprovado e cargo concedido. O nick ainda não foi localizado no clã; use **VINCULAR NICK** no log quando ele estiver disponível.';

        return interaction.reply({
          content: mensagem,
          flags: MessageFlags.Ephemeral
        });
      }

      // ==========================================================
      // VINCULAR NICK — AÇÃO EXCLUSIVA DO LOG
      // ==========================================================
      if (acao === 'vincular') {
        const nick = extrairNickDoLog(interaction);

        if (!nick) {
          return interaction.reply({
            content: '❌ Não foi possível identificar o nickname neste log.',
            flags: MessageFlags.Ephemeral
          });
        }

        const resultado = await tentarVincularNick(nick, userId, interaction.user.tag);

        if (resultado.status === 'NÃO ENCONTRADO') {
          return interaction.reply({
            content:
              `❌ O nickname **${nick}** ainda não foi encontrado nos dados atuais do clã.\n\n` +
              'Atualize os dados do clã e tente novamente.',
            flags: MessageFlags.Ephemeral
          });
        }

        if (resultado.status === 'JÁ VINCULADO') {
          return interaction.reply({
            content:
              `⚠️ O nickname **${nick}** já está vinculado a outro usuário do Discord.`,
            flags: MessageFlags.Ephemeral
          });
        }

        // Remove o botão para impedir novo vínculo acidental.
        await interaction.message.edit({
          components: []
        }).catch(() => {});

        await interaction.reply({
          content:
            `✅ O nickname **${nick}** foi vinculado ao usuário <@${userId}> com sucesso.`,
          flags: MessageFlags.Ephemeral
        });

        // Adiciona informação de vínculo ao próprio log.
        const embedAtual = interaction.message.embeds[0];

        if (embedAtual) {
          const novoEmbed = EmbedBuilder.from(embedAtual)
            .addFields({
              name: '🔗 Vínculo realizado',
              value: `<@${userId}> — por <@${interaction.user.id}>`,
              inline: false
            });

          await interaction.message.edit({
            embeds: [novoEmbed],
            components: []
          }).catch(() => {});
        }

        log(
          `🔗 Vínculo posterior realizado: ${nick} → ${userId} por ${interaction.user.tag}`
        );

        return;
      }

      // ==========================================================
      // REPROVAR
      // ==========================================================
      if (acao === 'reprovar') {
        await interaction.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0xed4245)
              .setTitle('❌ RECRUTAMENTO REPROVADO')
              .setDescription(
                `O candidato <@${userId}> foi reprovado no recrutamento.`
              )
              .addFields(
                {
                  name: '👤 Candidato',
                  value: `<@${userId}>`,
                  inline: true
                },
                {
                  name: '👮 Responsável',
                  value: `<@${interaction.user.id}>`,
                  inline: true
                }
              )
              .setTimestamp()
          ]
        });

        const nick = extrairNickDoTicket(interaction);

        await updateLatestFormResult({
          key: userId,
          type: 'recrutamento',
          result: 'REPROVADO',
          responsible: interaction.user.id,
        }).catch(() => {});
        await recordEvent(userId, { type: 'recrutamento', action: 'reprovado', by: interaction.user.id }).catch(() => {});

        await enviarLog(
          interaction,
          userId,
          'REPROVADO',
          nick
        );

        return interaction.reply({
          content: '❌ Recrutamento reprovado.',
          flags: MessageFlags.Ephemeral
        });
      }

      // ==========================================================
      // FECHAR
      // ==========================================================
      if (acao === 'fechar') {
        await interaction.reply({
          content: '🔒 Ticket será fechado em 5 segundos.'
        });

        const nick = extrairNickDoTicket(interaction);

        await enviarLog(
          interaction,
          userId,
          'TICKET FECHADO',
          nick
        );

        if (config.apagarTicketAoFechar) {
          setTimeout(async () => {
            await interaction.channel
              .delete(`Ticket fechado por ${interaction.user.tag}`)
              .catch(() => {});
          }, config.tempoParaApagar || 5000);
        }

        return;
      }

    } catch (error) {
      logLinha();
      log(`❌ Erro nas ações do recrutamento: ${error.stack || error}`);

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: '❌ Ocorreu um erro ao processar esta ação.',
          flags: MessageFlags.Ephemeral
        }).catch(() => {});
      }
    }
  }
};


// ============================================================
// EXTRAIR FORMULÁRIO COMPLETO DO TICKET
// ============================================================
function extrairFormularioDoTicket(interaction) {
  try {
    const embed = interaction.message?.embeds?.[0];

    if (!embed?.fields?.length) return [];

    const secoesFormulario = [
      '👤 INFORMAÇÕES PESSOAIS',
      '🎯 INTERESSE NO CLÃ',
      '🏆 EXPERIÊNCIA',
      '📝 INFORMAÇÕES ADICIONAIS'
    ];

    return embed.fields
      .filter(field =>
        secoesFormulario.some(nome =>
          field.name?.trim().toLowerCase() === nome.toLowerCase()
        )
      )
      .map(field => ({
        name: field.name,
        value: field.value || 'Não informado',
        inline: false
      }));
  } catch {
    return [];
  }
}

// ============================================================
// EXTRAIR NICK DO EMBED DO TICKET
// ============================================================
function extrairNickDoTicket(interaction) {
  try {
    const embed = interaction.message?.embeds?.[0];

    if (!embed) return null;

    // Primeiro tenta a descrição.
    const descricao = embed.description || '';
    const matchDescricao = descricao.match(
      /🎮\s*\*\*Nick:\*\*\s*`([^`]+)`/i
    );

    if (matchDescricao?.[1]) {
      return matchDescricao[1].trim();
    }

    // Depois procura no campo INFORMAÇÕES PESSOAIS.
    const campo = embed.fields?.find(
      field => /INFORMAÇÕES PESSOAIS/i.test(field.name)
    );

    if (campo?.value) {
      const matchCampo = campo.value.match(
        /\*\*Nick:\*\*\s*([^\n]+)/i
      );

      if (matchCampo?.[1]) {
        return limparValorEmbed(matchCampo[1]);
      }
    }

    return null;
  } catch {
    return null;
  }
}

// ============================================================
// EXTRAIR NICK DO LOG
// ============================================================
function extrairNickDoLog(interaction) {
  try {
    const embed = interaction.message?.embeds?.[0];

    if (!embed) return null;

    const campo = embed.fields?.find(
      field => /🎮\s*Nick/i.test(field.name)
    );

    if (!campo?.value) return null;

    return limparValorEmbed(campo.value);
  } catch {
    return null;
  }
}

function limparValorEmbed(valor) {
  return String(valor)
    .replace(/`/g, '')
    .replace(/\*\*/g, '')
    .trim();
}

// ============================================================
// VINCULAR NICK AO SAVE DATA
// ============================================================
async function tentarVincularNick(nick, discordUserId, discordTag = '') {
  try {
    if (!nick) {
      return {
        status: 'NÃO ENCONTRADO',
        membro: null
      };
    }

    if (!fs.existsSync(dataPath)) {
      log(`⚠️ saveData.json não encontrado: ${dataPath}`);

      return {
        status: 'NÃO ENCONTRADO',
        membro: null
      };
    }

    const raw = fs.readFileSync(dataPath, 'utf8');
    const data = JSON.parse(raw);

    if (!Array.isArray(data.members)) {
      return {
        status: 'NÃO ENCONTRADO',
        membro: null
      };
    }

    const membro = data.members.find(
      m =>
        String(m.nickname || '').trim().toLowerCase() ===
        String(nick).trim().toLowerCase()
    );

    if (!membro) {
      return {
        status: 'NÃO ENCONTRADO',
        membro: null
      };
    }

    const tagAtual = String(membro.tag || '').trim();
    const discordtagAtual = String(membro.discordtag || '').trim();

    // Já vinculado ao próprio usuário.
    if (
      tagAtual === `<@${discordUserId}>`
    ) {
      return {
        status: 'VINCULADO',
        membro
      };
    }

    // Já vinculado a outra conta: não sobrescrever automaticamente.
    if (tagAtual || discordtagAtual) {
      return {
        status: 'JÁ VINCULADO',
        membro
      };
    }

    membro.discordtag = discordTag || '';
    membro.tag = `<@${discordUserId}>`;

    await fs.promises.writeFile(
      dataPath,
      JSON.stringify(data, null, 2),
      'utf8'
    );

    return {
      status: 'VINCULADO',
      membro
    };

  } catch (error) {
    logLinha();
    log(`❌ Erro ao vincular nick ${nick}: ${error.stack || error}`);

    return {
      status: 'ERRO',
      membro: null
    };
  }
}

// ============================================================
// STATUS DO VÍNCULO
// ============================================================
function formatarStatusVinculo(vinculo) {
  switch (vinculo?.status) {
    case 'VINCULADO':
      return '✅ Vinculado ao Discord';

    case 'JÁ VINCULADO':
      return '⚠️ Já vinculado a outro Discord';

    case 'NÃO ENCONTRADO':
      return '⏳ Nick ainda não encontrado no clã';

    case 'ERRO':
      return '❌ Erro ao tentar vincular';

    default:
      return '⚠️ Não processado';
  }
}

// ============================================================
// LOG DO RECRUTAMENTO
// ============================================================
async function enviarLog(
  interaction,
  userId,
  resultado,
  nick = null,
  vinculo = null
) {
  try {
    const canal =
      interaction.guild.channels.cache.get(config.canalLogs);

    if (!canal) {
      log(
        `⚠️ Canal de logs não encontrado: ${config.canalLogs}`
      );
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(
        resultado === 'APROVADO'
          ? 0x57f287
          : resultado === 'REPROVADO'
            ? 0xed4245
            : 0x5865f2
      )
      .setTitle('📋 LOG DE RECRUTAMENTO OMSF')
      .setDescription(
        `Registro completo do recrutamento de <@${userId}>.`
      )
      .addFields(
        {
          name: '👤 Candidato',
          value: `<@${userId}>`,
          inline: true
        },
        {
          name: '🎮 Nick',
          value: nick ? `\`${nick}\`` : 'Não identificado',
          inline: true
        },
        {
          name: '📊 Resultado',
          value: resultado,
          inline: true
        },
        {
          name: '👮 Responsável',
          value: `<@${interaction.user.id}>`,
          inline: true
        },
        {
          name: '🎫 Ticket',
          value: interaction.channel.name,
          inline: false
        }
      );

    // ==========================================================
    // FORMULÁRIO COMPLETO
    //
    // O ticket contém as quatro seções originais do formulário.
    // Copiamos essas seções para o log para que o histórico continue
    // completo mesmo depois que o ticket for apagado.
    // ==========================================================
    const formulario = extrairFormularioDoTicket(interaction);

    if (formulario.length) {
      embed.addFields(
        {
          name: '━━━━━━━━━━━━━━━━━━━━',
          value: '📋 **FORMULÁRIO COMPLETO**',
          inline: false
        },
        ...formulario
      );
    } else {
      embed.addFields({
        name: '📋 FORMULÁRIO COMPLETO',
        value: '⚠️ Não foi possível recuperar os dados completos do formulário a partir do ticket.',
        inline: false
      });
    }

    embed.setTimestamp();

    const componentes = [];

    // Só disponibiliza vínculo posterior quando:
    // 1) o recrutamento foi aprovado;
    // 2) temos o nick;
    // 3) o nick ainda não foi vinculado.
    if (
      resultado === 'APROVADO' &&
      nick &&
      vinculo &&
      (
        vinculo.status === 'NÃO ENCONTRADO'
      )
    ) {
      componentes.push(
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(
              `recrutamento_vincular_${userId}`
            )
            .setLabel('VINCULAR NICK')
            .setEmoji('🔗')
            .setStyle(ButtonStyle.Primary)
        )
      );
    }

    if (resultado === 'APROVADO' && vinculo) {
      embed.addFields({
        name: '🔗 Status do vínculo',
        value: formatarStatusVinculo(vinculo),
        inline: false
      });
    }

    await canal.send({
      embeds: [embed],
      components: componentes
    });

  } catch (error) {
    log(
      `❌ Erro ao enviar log: ${error.message || error}`
    );
  }
}

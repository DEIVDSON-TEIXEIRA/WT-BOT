import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MessageFlags } from 'discord.js';

import {
  log,
  logLinha
} from '../utils/logger.js';

// ============================================================
// COMPATIBILIDADE COM ESM
// ============================================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================
// CONFIG
// ============================================================

const configPath = path.join(
  __dirname,
  '..',
  'config.json'
);

const config = JSON.parse(
  fs.readFileSync(configPath, 'utf-8')
);

// ============================================================
// BOTÃO VISITANTE
// ============================================================

export default {

  customId: 'visitante',

  async execute(interaction) {

    try {

      // ==========================================================
      // ID DO CARGO VISITANTE
      // ==========================================================

      const cargoId =
        config.cargos?.visitante;

      if (!cargoId) {

        logLinha();

        log(
          '❌ ID do cargo VISITANTE não está definido no config.json.'
        );

        return await interaction.reply({

          content:
            '❌ O cargo de **VISITANTE** não está configurado corretamente. Avise um administrador.',

          flags:
            MessageFlags.Ephemeral

        });

      }

      // ==========================================================
      // LOCALIZAR CARGO
      // ==========================================================

      const cargo =
        interaction.guild.roles.cache.get(
          cargoId
        );

      if (!cargo) {

        logLinha();

        log(
          `❌ Cargo VISITANTE com ID "${cargoId}" não foi encontrado no servidor.`
        );

        return await interaction.reply({

          content:
            '❌ O cargo de **VISITANTE** não foi encontrado no servidor. Avise um administrador.',

          flags:
            MessageFlags.Ephemeral

        });

      }

      // ==========================================================
      // MEMBRO
      // ==========================================================

      const membro =
        interaction.member;

      // ==========================================================
      // VERIFICAR SE JÁ POSSUI
      // ==========================================================

      if (
        membro.roles.cache.has(
          cargo.id
        )
      ) {

        return await interaction.reply({

          content:
            `👤 Você já possui o cargo ${cargo}.`,

          flags:
            MessageFlags.Ephemeral

        });

      }

      // ==========================================================
      // ADICIONAR CARGO
      // ==========================================================

      await membro.roles.add(

        cargo,

        'Cargo VISITANTE concedido através do painel OMSF'

      );

      // ==========================================================
      // RESPOSTA AO USUÁRIO
      // ==========================================================

      await interaction.reply({

        content:

          `👤 **Cargo VISITANTE concedido com sucesso!**\n\n` +

          `Você recebeu o cargo ${cargo}.\n` +

          `Seja bem-vindo(a) à comunidade **OMSF**! 🔰`,

        flags:
          MessageFlags.Ephemeral

      });

      // ==========================================================
      // LOG NO CONSOLE
      // ==========================================================

      logLinha();

      log(
        `👤 ${membro.user.tag} recebeu o cargo ${cargo.name} através do painel VISITANTE.`
      );

    } catch (error) {

      // ==========================================================
      // TRATAMENTO DE ERRO
      // ==========================================================

      logLinha();

      log(
        `❌ Erro ao atribuir cargo VISITANTE: ${
          error?.message || error
        }`
      );

      // ==========================================================
      // RESPONDER CASO AINDA NÃO TENHA RESPONDIDO
      // ==========================================================

      if (
        !interaction.replied &&
        !interaction.deferred
      ) {

        await interaction.reply({

          content:
            '❌ Ocorreu um erro ao atribuir o cargo de visitante. Tente novamente mais tarde.',

          flags:
            MessageFlags.Ephemeral

        }).catch(() => {});

      }

    }

  }

};
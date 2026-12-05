import recrutamentoConfig from '../config/recrutamento.js';

export default {

  name: 'interactionCreate',

  async execute(interaction, client) {

    try {

      // ============================================================
      // SLASH COMMAND
      // ============================================================

      if (interaction.isChatInputCommand()) {

        const command =
          client.commands.get(
            interaction.commandName
          );

        if (command) {

          await command.execute(
            interaction,
            client
          );

        }

        return;
      }


      // ============================================================
      // SELETOR DE CARGO — ALERTA DE BATALHA
      // ============================================================

      if (interaction.isRoleSelectMenu() && interaction.customId === 'clan_alerta_mencao') {
        const { drafts, isStaff } = await import('../modals/clanAlertaModal.js');
        if (!isStaff(interaction)) {
          return interaction.reply({ content: '🚫 Apenas a Staff pode configurar os alertas.', flags: 64 });
        }

        const draft = drafts.get(interaction.user.id);
        if (!draft || draft.guildId !== interaction.guildId) {
          return interaction.reply({ content: '⚠️ Essa configuração expirou. Abra **Alertas de batalha** na Central novamente.', flags: 64 });
        }

        const roleId = interaction.values?.[0] ?? null;
        if (roleId) {
          const role = interaction.guild.roles.cache.get(roleId);
          if (!role) return interaction.reply({ content: '❌ Cargo não encontrado.', flags: 64 });
          if (role.managed) return interaction.reply({ content: '❌ Esse cargo é gerenciado pelo Discord e não pode ser mencionado pelo bot.', flags: 64 });
          draft.mentionRoleId = roleId;
          return interaction.update({ content: `📢 Menção selecionada: <@&${roleId}>\n\nAgora clique em **Continuar • Horários**.`, components: interaction.message.components });
        }

        draft.mentionRoleId = null;
        return interaction.update({ content: '📢 Nenhuma menção será adicionada automaticamente.\n\nAgora clique em **Continuar • Horários**.', components: interaction.message.components });
      }


      // ============================================================
      // BOTÕES
      // ============================================================

      if (interaction.isButton()) {

        let button =
          client.buttons.get(
            interaction.customId
          );


        // ==========================================================
        // IDENTIFICAR BOTÕES QUE EXIGEM STAFF
        // ==========================================================

        const botaoStaff =

          // RECRUTAMENTO
          /^recrutamento_(aprovar|reprovar|fechar|vincular)_\d+$/
            .test(interaction.customId)

          ||

          // AMIGOS
          /^amigo_(aprovar|reprovar|fechar)_\d+$/
            .test(interaction.customId);


        // ==========================================================
        // VERIFICAR PERMISSÃO DA STAFF
        // ==========================================================

        if (botaoStaff) {

          const cargoRecrutadorId =
            recrutamentoConfig.cargoRecrutador;


          const membro =
            interaction.member;


          const possuiCargoStaff =
            membro?.roles?.cache?.has(
              cargoRecrutadorId
            );


          // --------------------------------------------------------
          // NÃO É STAFF
          // --------------------------------------------------------

          if (!possuiCargoStaff) {

            console.log(
              `🚫 ${interaction.user.tag} tentou utilizar botão restrito: ${interaction.customId}`
            );


            if (
              !interaction.replied &&
              !interaction.deferred
            ) {

              await interaction.reply({

                content:
                  '🚫 **Acesso negado.**\n\nApenas membros autorizados da **Staff** podem utilizar este botão.',

                flags: 64

              }).catch(() => {});

            }

            return;
          }

        }


        if (!button) {
          if (/^(admin|clan)_(sync|naovinculados|status|hierarquia|atividade|atualizar|alertas)$/.test(interaction.customId)) button=client.buttons.get('central_acoes');
          else if (/^ficha_(formulario|cargos|historico|vinculo):.+$/.test(interaction.customId)) button=client.buttons.get('ficha_acoes');
          else if (/^vinculo_(aprovar|ignorar)_.+$/.test(interaction.customId) || interaction.customId === 'vinculos_atualizar') button=client.buttons.get('vinculos_acoes');
        }

        // ==========================================================
        // BOTÕES DINÂMICOS
        // ==========================================================

        if (!button) {


          // --------------------------------------------------------
          // RECRUTAMENTO — CONTINUAR
          // --------------------------------------------------------

          if (

            /^recrutamento_continuar_[23]_\d+$/
              .test(
                interaction.customId
              )

          ) {

            button =
              client.buttons.get(
                'recrutamento_acoes'
              );

          }


          // --------------------------------------------------------
          // RECRUTAMENTO — APROVAR / REPROVAR / FECHAR / VINCULAR
          // --------------------------------------------------------

          else if (

            /^recrutamento_(aprovar|reprovar|fechar|vincular)_\d+$/
              .test(
                interaction.customId
              )

          ) {

            button =
              client.buttons.get(
                'recrutamento_acoes'
              );

          }


          // --------------------------------------------------------
          // AMIGOS — APROVAR / REPROVAR / FECHAR
          // --------------------------------------------------------

          else if (

            /^amigo_(aprovar|reprovar|fechar)_\d+$/
              .test(
                interaction.customId
              )

          ) {

            button =
              client.buttons.get(
                'amigos_acoes'
              );

          }

        }


        // ==========================================================
        // EXECUTAR BOTÃO
        // ==========================================================

        if (button) {

          await button.execute(
            interaction,
            client
          );

        }

        else {

          console.warn(
            `⚠️ Botão não encontrado: ${interaction.customId}`
          );

        }

        return;
      }


      // ============================================================
      // MODAIS
      // ============================================================

      if (interaction.isModalSubmit()) {

        let modal =
          client.modals.get(
            interaction.customId
          );


        // ==========================================================
        // MODAIS DE RECRUTAMENTO
        // ==========================================================

        if (!modal) {

          if (

            /^recrutamento_modal_[123]$/
              .test(
                interaction.customId
              )

          ) {

            modal =
              client.modals.get(
                'recrutamento_modal'
              );

          }

        }


        // ==========================================================
        // MODAL DE AMIGOS
        // ==========================================================

        if (!modal) {

          if (
            interaction.customId ===
            'amigos_modal'
          ) {

            modal =
              client.modals.get(
                'amigos_modal'
              );

          }

        }


        // ==========================================================
        // EXECUTAR MODAL
        // ==========================================================

        if (modal) {

          await modal.execute(
            interaction,
            client
          );

        }

        else {

          console.warn(
            `⚠️ Modal não encontrado: ${interaction.customId}`
          );

        }

        return;
      }

    } catch (error) {

      console.error(
        '❌ Erro no interactionCreate:',
        error
      );


      // ============================================================
      // RESPOSTA DE ERRO
      // ============================================================

      try {

        if (
          !interaction.replied &&
          !interaction.deferred
        ) {

          await interaction.reply({

            content:
              '❌ Ocorreu um erro ao processar esta interação.',

            flags: 64

          }).catch(() => {});

        }

        else if (
          interaction.deferred
        ) {

          await interaction.editReply({

            content:
              '❌ Ocorreu um erro ao processar esta interação.'

          }).catch(() => {});

        }

      } catch {}

    }

  }

};
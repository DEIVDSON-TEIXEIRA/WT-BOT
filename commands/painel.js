import {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

export default {

  data: new SlashCommandBuilder()

    .setName('painel')

    .setDescription(
      'Envia o painel de recrutamento e regras do servidor.'
    ),


  async execute(interaction) {

    // ============================================================
    // CARGOS
    // ============================================================

    const cargoMembro =
      interaction.guild.roles.cache.get(
        '1178783261741297817'
      );


    const cargoAmigos =
      interaction.guild.roles.cache.get(
        '1081460134649266206'
      );


    const cargoRecruta =
      interaction.guild.roles.cache.get(
        '1543429414635835492'
      );


    const cargoVisitante =
      interaction.guild.roles.cache.get(
        '1543429227217420439'
      );


    // ============================================================
    // MENTIONABLE
    // ============================================================

    for (
      const cargo of [
        cargoMembro,
        cargoAmigos,
        cargoRecruta,
        cargoVisitante
      ]
    ) {

      if (
        cargo &&
        !cargo.mentionable
      ) {

        await cargo.setMentionable(
          true,
          'Para uso no painel'
        );

      }

    }


    // ============================================================
    // EMBED
    // ============================================================

    const embed =
      new EmbedBuilder()

        .setColor(0xe74c3c)

        .setTitle(
          '🔰 [┾OMSF┿] ORDEM MILITAR SEM FRONTEIRA 🔰'
        )

        .setDescription(`

**📜 REGRAS OFICIAIS DO SERVIDOR**

Este servidor é focado em amizade, respeito mútuo e na experiência coletiva dentro do War Thunder, especialmente para os membros do clã OMSF.

**1️⃣ Respeito em primeiro lugar**

Trate todos com cordialidade, independente de cargo, idade ou tempo de clã.

**2️⃣ Hierarquia é essencial**

Siga as orientações dos membros da staff e respeite os cargos definidos.

**3️⃣ Proibido conteúdo impróprio**

É proibido conteúdo sexual, obsceno, pornográfico, ilegal, ofensivo, político extremista ou militar extremista.

**4️⃣ Zero tolerância ao preconceito**

Racismo, xenofobia, homofobia, machismo ou discurso de ódio não serão tolerados.

**5️⃣ Nada de spam ou flood**

Evite spam, flood, mentions excessivas e uso inadequado dos canais.

**6️⃣ Divulgação somente com autorização**

Não divulgue servidores, links ou propagandas sem autorização.

**7️⃣ Respeite as regras do jogo**

Não utilize cheats, hacks ou exploits.

**8️⃣ Ajuda mútua**

Ajude os demais membros e compartilhe conhecimento.

**9️⃣ Feedback construtivo**

Críticas e sugestões são bem-vindas quando feitas com respeito.

**🔟 Moderação responsável**

A equipe de moderação deve agir de forma imparcial.

⭐ **DIVIRTA-SE!**

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎖️ **RECRUTAMENTO OMSF**

Quer fazer parte da **Ordem Militar sem Fronteira**?

Clique em **🎖️ RECRUTAR** para iniciar o formulário.

O formulário possui **3 etapas** e, ao finalizar, será criado automaticamente um **ticket privado** para análise da equipe.

Caso aprovado, você receberá o cargo ${cargoRecruta?.toString() || '`Cargo RECRUTA não encontrado`'}.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🟢 **AMIGOS**

Se você é amigo de algum membro do esquadrão, clique em **🟢 AMIGOS**.

Será aberto um formulário para informar **de quem você é amigo** e algumas informações sobre a relação.

Após o envio, será criado um **ticket privado** para análise da equipe.

O cargo somente será concedido **após aprovação**.

Cargo: ${cargoAmigos?.toString() || '`Cargo AMIGOS não encontrado`'}.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

👤 **VISITANTE**

Se você está apenas conhecendo nossa comunidade, clique em **👤 VISITANTE**.

Você receberá o cargo ${cargoVisitante?.toString() || '`Cargo VISITANTE não encontrado`'} e poderá conhecer nosso servidor.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Aproveite o servidor e bom jogo, soldado! 🛩️🪖

        `)

        .setImage(
          'https://media.discordapp.net/attachments/1388319134764367952/1550296566747758742/8f2325e1-fc79-4229-8570-7f96713ebded.png?ex=6aadd1b0&is=6aac8030&hm=443b141d002efc77d84a363b57d69be82bf9e41a06748cc692039d824d796383&=&format=webp&quality=lossless'
        )

        .setFooter({

          text:
            'OMSF • Ordem Militar sem Fronteira'

        })

        .setTimestamp();


    // ============================================================
    // BOTÕES
    // ============================================================

    const row =
      new ActionRowBuilder()

        .addComponents(


          // ========================================================
          // RECRUTAR
          // ========================================================

          new ButtonBuilder()

            .setCustomId(
              'vincular_nick'
            )

            .setLabel(
              'RECRUTAR'
            )

            .setEmoji('🎖️')

            .setStyle(
              ButtonStyle.Primary
            ),


          // ========================================================
          // AMIGOS
          // ========================================================

          new ButtonBuilder()

            .setCustomId(
              'sou_convidado'
            )

            .setLabel(
              'AMIGOS'
            )

            .setEmoji('🟢')

            .setStyle(
              ButtonStyle.Success
            ),


          // ========================================================
          // VISITANTE
          // ========================================================

          new ButtonBuilder()

            .setCustomId(
              'visitante'
            )

            .setLabel(
              'VISITANTE'
            )

            .setEmoji('👤')

            .setStyle(
              ButtonStyle.Secondary
            )

        );


    // ============================================================
    // ENVIA PAINEL
    // ============================================================

    await interaction.reply({

      embeds: [
        embed
      ],

      components: [
        row
      ]

    });

  }

};
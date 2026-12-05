import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs/promises';
import path from 'path';

import { log, logLinha } from '../utils/logger.js';

const url =
  'https://warthunder.com/en/community/claninfo/ORDEM%20MILITAR%20SEM%20FRONTEIRA';

// Endpoint REAL do leaderboard
const leaderboardBaseUrl =
  'https://warthunder.com/en/community/getclansleaderboard/dif/_hist/page';

const leaderboardSort = 'dr_era5';

const filePath = path.join('data', 'saveData.json');

const cargoMap = {
  Commander: 'Comandante',
  'clan/deputy': 'Vice-Comandante',
  Deputy: 'Vice-Comandante',
  'clan/officer': 'Oficial',
  Officer: 'Oficial',
  'clan/sergeant': 'Sargento',
  Sergeant: 'Sargento',
  'clan/regular': 'Soldado',
  Private: 'Soldado',
};


/**
 * ============================================================
 * NORMALIZAR NOME
 * ============================================================
 */
function normalizarNome(nome) {
  return String(nome || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}


/**
 * ============================================================
 * OBTER POSIÇÃO GLOBAL DO CLÃ
 * ============================================================
 *
 * O War Thunder retorna JSON através de:
 *
 * /community/getclansleaderboard/dif/_hist/page/X/sort/dr_era5
 *
 * Cada resposta possui:
 *
 * {
 *   status: "ok",
 *   data: [...]
 * }
 *
 * Dentro de cada clã:
 *
 * pos  -> posição no ranking
 * name -> nome do clã
 * tag  -> tag visual
 * tagl -> tag normalizada
 */
async function obterPosicaoGlobalClan(clanName) {
  try {
    const nomeProcurado = normalizarNome(clanName);

    // OMSF
    const TAG_CLAN = 'omsf';

    /*
     * O ranking atual utiliza aproximadamente 20 clãs por página.
     *
     * Começamos pela página correspondente à posição conhecida
     * do OMSF (#178 = página 9).
     *
     * Depois continuamos caso ele tenha mudado de posição.
     */
    const PAGINA_INICIAL = 9;

    /*
     * Limite de segurança.
     *
     * Se o clã cair bastante no ranking, ainda conseguimos
     * encontrá-lo sem fazer centenas de requisições.
     */
    const MAX_PAGINAS = 30;

    /*
     * Primeiro procura da página atual para frente.
     *
     * Isso evita consultar desde a página 1 toda vez.
     */
    const paginas = [];

    for (let page = PAGINA_INICIAL; page <= MAX_PAGINAS; page++) {
      paginas.push(page);
    }

    /*
     * Se não encontrar, procura também as páginas anteriores.
     *
     * Assim, se o OMSF subir bastante no ranking,
     * continuaremos encontrando.
     */
    for (let page = PAGINA_INICIAL - 1; page >= 1; page--) {
      paginas.push(page);
    }

    for (const page of paginas) {
      const leaderboardUrl =
        `${leaderboardBaseUrl}/${page}/sort/${leaderboardSort}`;

      log(`🔎 Consultando leaderboard - página ${page}...`);

      try {
        const response = await axios.get(leaderboardUrl, {
          timeout: 15000,

          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/154 Safari/537.36',

            Accept:
              'application/json, text/plain, */*',

            'Accept-Language':
              'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',

            Referer:
              'https://warthunder.com/en/community/clansleaderboard/',
          },
        });

        const resposta = response.data;

        /*
         * Verifica se o War Thunder respondeu corretamente.
         */
        if (
          !resposta ||
          resposta.status !== 'ok' ||
          !Array.isArray(resposta.data)
        ) {
          log(
            `⚠️ Resposta inválida do leaderboard na página ${page}.`
          );

          continue;
        }

        /*
         * Procura o OMSF.
         *
         * Prioridade:
         *
         * 1. tagl = omsf
         * 2. tag = ┺OMSF┻
         * 3. nome do clã
         */
        const clanEncontrado = resposta.data.find((item) => {
          const tagl =
            normalizarNome(item.tagl);

          const tag =
            normalizarNome(item.tag);

          const nome =
            normalizarNome(item.name);

          return (
            tagl === TAG_CLAN ||
            tag === TAG_CLAN ||
            nome === nomeProcurado
          );
        });

        /*
         * Encontrou o OMSF.
         */
        if (clanEncontrado) {
          const position =
            Number(clanEncontrado.pos) || null;

          if (position === null) {
            log(
              '⚠️ OMSF encontrado, mas a posição não foi informada.'
            );

            return null;
          }

          log(
            `🏆 OMSF encontrado no leaderboard: #${position}`
          );

          log(
            `🏷️ Tag: ${clanEncontrado.tag || 'N/A'}`
          );

          log(
            `👥 Membros no ranking: ${clanEncontrado.members_cnt ?? 'N/A'}`
          );

          return position;
        }

      } catch (error) {
        log(
          `⚠️ Erro ao consultar página ${page}: ${
            error.message || error
          }`
        );

        /*
         * Se uma página falhar, continua tentando as outras.
         */
        continue;
      }
    }

    log(
      `⚠️ Clã "${clanName}" não encontrado no leaderboard.`
    );

    return null;

  } catch (error) {
    log(
      `❌ Erro ao obter posição global do clã: ${
        error.message || error
      }`
    );

    return null;
  }
}


/**
 * ============================================================
 * ATUALIZAR DADOS COMPLETOS DO CLÃ
 * ============================================================
 */
export async function atualizarDadosClan() {
  try {

    /*
     * ========================================================
     * 1. PÁGINA DO CLÃ
     * ========================================================
     */

    const { data: html } = await axios.get(url, {
      timeout: 15000,

      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/154 Safari/537.36',

        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',

        'Accept-Language':
          'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });

    const $ = cheerio.load(html);

    const clanName =
      $('.squadrons-info__title')
        .text()
        .trim();

    const date =
      $('.squadrons-info__meta-item--date')
        .text()
        .replace('date of creation: ', '')
        .trim();


    /*
     * ========================================================
     * 2. RATING DO ESQUADRÃO
     * ========================================================
     */

    const squadronRating =
      Number(
        $('.squadrons-counter__item .squadrons-counter__count-icon--stat')
          .parent()
          .find('.squadrons-counter__value')
          .text()
          .trim()
      ) || 0;


    /*
     * ========================================================
     * 3. ATIVIDADE TOTAL
     * ========================================================
     */

    const totalActivity =
      Number(
        $('.squadrons-counter__item .squadrons-counter__count-icon--activity')
          .parent()
          .find('.squadrons-counter__value')
          .text()
          .trim()
      ) || 0;


    /*
     * ========================================================
     * 4. ESTATÍSTICAS
     * ========================================================
     */

    const statItems =
      $('.squadrons-profile__header-stat .squadrons-stat__item-value')
        .toArray()
        .map((el) =>
          $(el)
            .text()
            .trim()
        )
        .filter(
          (text) =>
            text &&
            (
              !isNaN(
                text
                  .replace(/\./g, '')
                  .replace(/,/g, '')
                  .replace(/[dh]/g, '')
                  .replace(/\s/g, '')
              ) ||
              text.includes('d') ||
              text.includes('h')
            )
        );

    const airTargetsDestroyed =
      Number(statItems[0]) || 0;

    const groundTargetsDestroyed =
      Number(statItems[1]) || 0;

    const deaths =
      Number(statItems[2]) || 0;

    const flightTime =
      statItems[3] || 'N/A';


    /*
     * ========================================================
     * 5. CARREGAR DADOS ANTERIORES
     * ========================================================
     */

    let dadosAnteriores = {};

    try {
      const raw =
        await fs.readFile(
          filePath,
          'utf8'
        );

      dadosAnteriores =
        JSON.parse(raw);

    } catch {
      log(
        'ℹ️ saveData.json ainda não existe ou está vazio.'
      );
    }

    const membrosAntigos =
      Array.isArray(dadosAnteriores.members)
        ? dadosAnteriores.members
        : [];

    const agora =
      new Date().toISOString();


    /*
     * ========================================================
     * 6. POSIÇÃO GLOBAL DO CLÃ
     * ========================================================
     */

    let globalPosition =
      await obterPosicaoGlobalClan(clanName);

    /*
     * Se o leaderboard estiver temporariamente indisponível,
     * mantém a posição que já estava salva.
     */
    if (globalPosition === null) {
      globalPosition =
        dadosAnteriores.globalPosition ?? null;

      if (globalPosition !== null) {
        log(
          `ℹ️ Mantendo posição anterior: #${globalPosition}`
        );
      }
    }


    /*
     * ========================================================
     * 7. MEMBROS
     * ========================================================
     */

    const members = [];

    const gridItems =
      $('.squadrons-members__grid-item')
        .toArray()
        .slice(6);

    for (
      let i = 0;
      i < gridItems.length;
      i += 6
    ) {

      const nickname =
        $(gridItems[i + 1])
          .text()
          .trim();

      const rating =
        $(gridItems[i + 2])
          .text()
          .trim();

      const activity =
        Number(
          $(gridItems[i + 3])
            .text()
            .trim()
        );

      const roleEn =
        $(gridItems[i + 4])
          .text()
          .trim();

      const joinedAt =
        $(gridItems[i + 5])
          .text()
          .trim();

      const discordtag =
        $(gridItems[i])
          .text()
          .trim();

      const role =
        cargoMap[roleEn] || roleEn;

      if (
        !nickname ||
        nickname === 'Player'
      ) {
        continue;
      }

      const antigo =
        membrosAntigos.find(
          (m) =>
            m.nickname === nickname
        );

      /*
       * Se a atividade mudou,
       * atualiza o lastActivityCheck.
       *
       * Se não mudou,
       * mantém a data anterior.
       */
      const lastActivityCheck =
        antigo &&
        antigo.activity === activity
          ? antigo.lastActivityCheck || agora
          : agora;

      members.push({
        ...(antigo || {}),

        id:
          antigo?.id ??
          (i / 6) + 1,

        nickname,

        role,

        joinedAt,

        rating:
          Number(rating),

        activity,

        lastActivityCheck,

        discordtag:
          antigo?.discordtag || '',

        tag:
          antigo?.tag || '',
      });
    }


    /*
     * ========================================================
     * 8. MONTAR JSON
     * ========================================================
     */

    const json = {
      ...dadosAnteriores,

      clanName,

      createdAt:
        dadosAnteriores.createdAt ||
        date,

      updatedAt:
        agora,

      /*
       * POSIÇÃO GLOBAL DO OMSF
       *
       * Exemplo:
       *
       * "globalPosition": 178
       */
      globalPosition,

      squadronRating,

      totalActivity,

      statistics: {
        ...(dadosAnteriores.statistics || {}),

        airTargetsDestroyed,

        groundTargetsDestroyed,

        deaths,

        flightTime,
      },

      members,

      /*
       * Preserva aplicações existentes.
       */
      applications:
        Array.isArray(
          dadosAnteriores.applications
        )
          ? dadosAnteriores.applications
          : [],
    };


    /*
     * ========================================================
     * 9. ESCRITA ATÔMICA
     * ========================================================
     */

    const tmpPath =
      `${filePath}.${process.pid}.tmp`;

    await fs.writeFile(
      tmpPath,
      JSON.stringify(
        json,
        null,
        2
      ),
      'utf8'
    );

    await fs.rename(
      tmpPath,
      filePath
    );


    /*
     * ========================================================
     * 10. LOG
     * ========================================================
     */

    logLinha();

    log(
      `✅ Dados do clã ${clanName} atualizados.`
    );

    log(
      `👥 Total de membros: ${members.length}`
    );

    if (globalPosition !== null) {

      log(
        `🏆 Posição global do clã: #${globalPosition}`
      );

    } else {

      log(
        `⚠️ Posição global do clã não encontrada.`
      );
    }

  } catch (error) {

    logLinha();

    log(
      `❌ Erro ao atualizar dados do clã: ${
        error.message || error
      }`
    );
  }
}
import { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } from 'discord.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const cargosAcimaDeSoldado = ["Comandante", "Vice-Comandante", "Oficial", "Sargento"];

const coresPorCargo = {
  "Comandante": "🔴",
  "Vice-Comandante": "🟠",
  "Oficial": "🟡",
  "Sargento": "🟢"
};

export const data = new SlashCommandBuilder()
  .setName('hierarquia')
  .setDescription('Hierarquia do clã.')
  .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator); // só admins podem usar

export async function execute(interaction) {
  // Verifica se é admin (extra segurança)
  if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    await interaction.reply({ content: '❌ Você precisa ser administrador para usar este comando.', ephemeral: true });
    return;
  }

  try {
    const filePath = path.join(__dirname, '..', 'data', 'saveData.json');
    const jsonData = await fs.readFile(filePath, 'utf-8');
    const clanData = JSON.parse(jsonData);

    const membrosFiltrados = clanData.members.filter(m => cargosAcimaDeSoldado.includes(m.role));

    if (membrosFiltrados.length === 0) {
      return interaction.reply('Nenhum membro encontrado com cargo acima de Soldado.');
    }

    // Agrupa membros por cargo
    const membrosPorCargo = {};
    for (const cargo of cargosAcimaDeSoldado) {
      membrosPorCargo[cargo] = membrosFiltrados.filter(m => m.role === cargo);
    }

    const embed = new EmbedBuilder()
      .setTitle(`Hierarquia do clã — ${clanData.clanName}`)
      .setColor('#0099ff')
      .setFooter({ text: `Atualizado em ${new Date(clanData.updatedAt).toLocaleDateString()}` });

    // Adiciona um campo para cada cargo com seus membros e emoji colorido
    for (const cargo of cargosAcimaDeSoldado) {
      const membros = membrosPorCargo[cargo];
      if (membros.length === 0) continue;

      const textoMembros = membros
        .map(m => `• **${m.nickname}** (Entrou: ${m.joinedAt})`)
        .join('\n');

      embed.addFields({ name: `${coresPorCargo[cargo]} ${cargo}`, value: textoMembros });
    }

    await interaction.reply({ embeds: [embed] });

  } catch (error) {
    console.error('Erro ao ler o arquivo JSON:', error);
    await interaction.reply({ content: '❌ Não foi possível ler os dados do clã.', ephemeral: true });
  }
}

export default { data, execute };

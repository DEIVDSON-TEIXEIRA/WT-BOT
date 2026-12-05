import { Client, GatewayIntentBits, Collection } from 'discord.js';
import dotenv from 'dotenv';

dotenv.config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

// Coleções para comandos, botões e modais
client.commands = new Collection();
client.buttons = new Collection();
client.modals = new Collection();

async function startBot() {
  try {
    // Carrega os handlers
    const { default: commandHandler } = await import('./handlers/commandHandler.js');
    await commandHandler(client);

    const { default: buttonHandler } = await import('./handlers/buttonHandler.js');
    await buttonHandler(client);

    const { default: modalHandler } = await import('./handlers/modalHandler.js');
    await modalHandler(client);

    const { default: eventHandler } = await import('./handlers/eventHandler.js');
    await eventHandler(client);

    // Inicia agendamento automático da atualização do clã
    //await import('./utils/agendador.js');

    // Faz login do bot
    await client.login(process.env.DISCORD_TOKEN);

    //console.log('🚀 Bot iniciado com comandos, botões, modais e agendador ativo!');
  } catch (error) {
    console.error('❌ Erro ao iniciar o bot:', error);
    process.exit(1);
  }
}

startBot();

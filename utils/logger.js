import chalk from 'chalk';

const LINHA = chalk.gray('────────────────────────────────────────────────────');

function getTimestamp() {
  return chalk.dim(new Date().toLocaleString('pt-BR', { hour12: false }));
}

export function logLinha() {
  console.log(LINHA);
}

export function log(msg) {
  console.log(`[${getTimestamp()}] ${msg}`);
}

export function logCategoria(titulo) {
  logLinha();
  log(`${chalk.cyan('📦 Categoria:')} ${chalk.yellowBright(`[${titulo}]`)}`);
}

export function logItem(item, emoji = '✅', indent = 4) {
  const prefix = ' '.repeat(indent) + chalk.green(`↳ ${emoji} ${item}`);
  log(prefix);
}

export function logTitulo(titulo, emoji = '🧠') {
  logLinha();
  log(`${chalk.magentaBright(`${emoji} ${titulo}`)}`);
  logLinha();
}

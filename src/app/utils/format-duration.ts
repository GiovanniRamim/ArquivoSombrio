export function formatarDuracao(segundos: number): string {
  const duracaoValida = Number.isFinite(segundos) && segundos >= 0 ? segundos : 0;
  const minutos = Math.floor(duracaoValida / 60);
  const segundosRestantes = String(Math.floor(duracaoValida % 60)).padStart(2, '0');
  return `${minutos}:${segundosRestantes}`;
}

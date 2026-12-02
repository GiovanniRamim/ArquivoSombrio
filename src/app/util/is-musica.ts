import type { MusicaPlayer } from '../models/musica-player.model';

export function isMusica(value: unknown): value is MusicaPlayer {
  if (typeof value !== 'object' || value === null) return false;
  const musica = value as Record<string, unknown>;

  return (
    (typeof musica['id'] === 'number' || typeof musica['id'] === 'string') &&
    typeof musica['titulo'] === 'string' &&
    (musica['artista'] === undefined || typeof musica['artista'] === 'string') &&
    typeof musica['link'] === 'string'
  );
}

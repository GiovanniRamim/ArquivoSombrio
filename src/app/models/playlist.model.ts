import { ListaReproducao } from './lista-reproducao.model';
import { Musica, MusicaJSON } from './musica.model';

export interface PlaylistJSON {
  id: string;
  nome: string;
  musicas: MusicaJSON[];
}

function gerarId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export class Playlist extends ListaReproducao {
  constructor(
    public id = gerarId(),
    public nome = 'Nova playlist',
    musicas: Musica[] = [],
  ) {
    super(musicas);
  }

  override toJSON(): PlaylistJSON {
    return {
      id: this.id,
      nome: this.nome,
      musicas: this.musicas.map((musica) => musica.toJSON()),
    };
  }

  static override fromJSON(value: unknown): Playlist {
    const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('A playlist possui um formato inválido.');
    }

    const playlist = parsed as Record<string, unknown>;
    if (typeof playlist['id'] !== 'string' || typeof playlist['nome'] !== 'string') {
      throw new Error('A playlist precisa de um ID e um nome válidos.');
    }

    return new Playlist(
      playlist['id'],
      playlist['nome'],
      ListaReproducao.fromJSON({ musicas: playlist['musicas'] }).musicas,
    );
  }
}

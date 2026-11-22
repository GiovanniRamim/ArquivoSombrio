import { Musica, MusicaJSON } from './musica.model';

export interface ListaReproducaoJSON {
  musicas: MusicaJSON[];
}

export class ListaReproducao {
  constructor(public musicas: Musica[] = []) {}

  toJSON(): ListaReproducaoJSON {
    return { musicas: this.musicas.map((musica) => musica.toJSON()) };
  }

  static fromJSON(value: unknown): ListaReproducao {
    if (
      typeof value !== 'object' ||
      value === null ||
      !Array.isArray((value as Record<string, unknown>)['musicas'])
    ) {
      throw new Error('A lista de reprodução possui um formato inválido.');
    }

    const musicas = (value as { musicas: unknown[] }).musicas.map(Musica.fromJSON);
    return new ListaReproducao(musicas);
  }
}

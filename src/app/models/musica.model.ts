export interface MusicaJSON {
  Artista: string;
  Obra: string;
  Link: string;
}

export class Musica implements MusicaJSON {
  constructor(
    public Artista = '',
    public Obra = '',
    public Link = '',
  ) {}

  toJSON(): MusicaJSON {
    return {
      Artista: this.Artista,
      Obra: this.Obra,
      Link: this.Link,
    };
  }

  static fromJSON(value: unknown): Musica {
    if (
      typeof value !== 'object' ||
      value === null ||
      typeof (value as Record<string, unknown>)['Artista'] !== 'string' ||
      typeof (value as Record<string, unknown>)['Obra'] !== 'string' ||
      typeof (value as Record<string, unknown>)['Link'] !== 'string'
    ) {
      throw new Error('Os dados da música possuem um formato inválido.');
    }

    const musica = value as MusicaJSON;
    return new Musica(musica.Artista, musica.Obra, musica.Link);
  }
}

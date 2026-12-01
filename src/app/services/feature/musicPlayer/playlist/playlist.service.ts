import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { ListaReproducao } from '../../../../models/lista-reproducao.model';
import { Musica } from '../../../../models/musica.model';
import { MusicaPlayer, getVideoId } from '../../../../models/musica-player.model';
import { Playlist } from '../../../../models/playlist.model';
import { CSVService } from '../../../data/spreadsheet/csv.service';
import { PlayerService } from '../player.service';
import { QueueService } from '../queue/queue.service';

const PLAYLISTS_STORAGE_KEY = 'arquivo-sombrio.playlists';

@Injectable({ providedIn: 'root' })
export class PlaylistService {
  private readonly playlistsSubject = new BehaviorSubject<Playlist[]>([]);
  readonly playlists: Observable<Playlist[]> = this.playlistsSubject.asObservable();

  private readonly playlistAtualSubject = new BehaviorSubject<Playlist | null>(null);
  readonly playlistAtual: Observable<Playlist | null> = this.playlistAtualSubject.asObservable();

  constructor(
    private readonly csvService: CSVService,
    private readonly player: PlayerService,
    private readonly queue: QueueService,
  ) {
    this.listarPlaylists();
  }

  obterPlaylists(): Playlist[] {
    return this.playlistsSubject.value;
  }

  obterPlaylistAtual(): Playlist | null {
    return this.playlistAtualSubject.value;
  }

  criarPlaylist(): Playlist | null {
    const playlist = new Playlist();
    const playlists = [...this.playlistsSubject.value, playlist];
    return this.atualizarCacheEEstado(playlists, playlist) ? playlist : null;
  }

  salvarPlaylist(): Playlist | null {
    const musicas = this.queue.queue().map((faixa) => this.converterParaMusica(faixa));
    const playlist = new Playlist(undefined, undefined, musicas);
    const playlists = [...this.playlistsSubject.value, playlist];
    return this.atualizarCacheEEstado(playlists, playlist) ? playlist : null;
  }

  salvarNaPlaylist(musica: Musica): boolean {
    const playlistAtual = this.playlistAtualSubject.value;
    if (!playlistAtual) {
      console.warn('Crie ou abra uma playlist antes de adicionar músicas.');
      return false;
    }

    const link = musica.Link.trim();
    if (!link) {
      console.warn('Não é possível adicionar uma música sem link.');
      return false;
    }
    if (playlistAtual.musicas.some((item) => item.Link === link)) return true;

    const atualizada = this.clonarPlaylist(playlistAtual, [
      ...playlistAtual.musicas,
      new Musica(musica.Artista, musica.Obra, link),
    ]);
    return this.substituirPlaylist(atualizada);
  }

  adicionarEmPlaylist(musica: Musica, destino: Playlist): boolean {
    const link = musica.Link.trim();
    if (!link) {
      console.warn('Não é possível adicionar uma música sem link.');
      return false;
    }

    const playlists = this.playlistsSubject.value;
    const playlistAlvo = playlists.find((playlist) => playlist.id === destino.id);
    if (!playlistAlvo) {
      console.warn(`A playlist "${destino.nome}" não está mais disponível.`);
      return false;
    }
    if (playlistAlvo.musicas.some((item) => item.Link.trim() === link)) return true;

    const atualizada = this.clonarPlaylist(playlistAlvo, [
      ...playlistAlvo.musicas,
      new Musica(musica.Artista, musica.Obra, link),
    ]);
    const proximas = playlists.map((playlist) =>
      playlist.id === atualizada.id ? atualizada : playlist,
    );
    const playlistAtual = this.playlistAtualSubject.value;
    const playlistAtualizada = playlistAtual?.id === atualizada.id
      ? atualizada
      : playlistAtual;

    return this.atualizarCacheEEstado(proximas, playlistAtualizada);
  }

  retirarDaPlaylist(musica: Musica, playlist: Playlist): boolean {
    const link = musica.Link.trim();
    if (!link) return false;

    const playlistAlvo = this.playlistsSubject.value.find((item) => item.id === playlist.id);
    if (!playlistAlvo) return false;

    const indice = playlistAlvo.musicas.findIndex((item) => item.Link.trim() === link);
    if (indice < 0) return false;

    const musicas = playlistAlvo.musicas.filter((_, i) => i !== indice);
    const atualizada = this.clonarPlaylist(playlistAlvo, musicas);
    return this.substituirPlaylist(atualizada);
  }

  alternarMusicaNaPlaylist(musica: Musica): boolean {
    const playlistAtual = this.playlistAtualSubject.value;
    if (!playlistAtual) return this.salvarNaPlaylist(musica);

    return playlistAtual.musicas.some((item) => item.Link === musica.Link.trim())
      ? this.retirarDaPlaylist(musica, playlistAtual)
      : this.salvarNaPlaylist(musica);
  }

  estaNaPlaylistAtual(musica: Musica | null | undefined): boolean {
    if (!musica) return false;
    return this.playlistAtualSubject.value?.musicas
      .some((item) => item.Link === musica.Link.trim()) ?? false;
  }

  exportarPlaylists(): boolean {
    return this.exportarPlaylist();
  }

  exportarPlaylist(playlist = this.playlistAtualSubject.value): boolean {
    if (!playlist) {
      console.warn('Não há uma playlist aberta para exportar.');
      return false;
    }

    this.csvService.exportarCSV(playlist.nome, {
      colunas: ['Artista', 'Obra', 'Link'],
      linhas: playlist.musicas.map((musica) => ({
        Artista: musica.Artista,
        Obra: musica.Obra,
        Link: musica.Link,
      })),
    });
    return true;
  }

  deletarPlaylist(playlist: Playlist): boolean {
    const playlists = this.playlistsSubject.value.filter((item) => item.id !== playlist.id);
    if (playlists.length === this.playlistsSubject.value.length) return false;

    const playlistAtual = this.playlistAtualSubject.value;
    const atual = playlistAtual?.id === playlist.id
      ? playlists[0] ?? null
      : playlists.find((item) => item.id === playlistAtual?.id) ?? null;
    return this.atualizarCacheEEstado(playlists, atual);
  }

  renomearPlaylist(nome: string, playlist = this.playlistAtualSubject.value): boolean {
    const nomeAtualizado = nome.trim();
    if (!playlist || !nomeAtualizado) return false;

    const playlists = this.playlistsSubject.value;
    const indice = playlists.findIndex((item) => item.id === playlist.id);
    if (indice < 0) return false;

    const atualizada = new Playlist(
      playlist.id,
      nomeAtualizado,
      playlist.musicas,
    );
    const proximas = playlists.map((item, i) => i === indice ? atualizada : item);
    const playlistAtual = this.playlistAtualSubject.value?.id === atualizada.id
      ? atualizada
      : this.playlistAtualSubject.value;
    return this.atualizarCacheEEstado(proximas, playlistAtual);
  }

  abrirPlaylist(playlist: Playlist): boolean {
    const cache = this.lerCache();
    if (!cache) return false;

    const serializada = cache[playlist.id];
    if (serializada === undefined) {
      console.warn(`A playlist "${playlist.nome}" não foi encontrada no sessionStorage.`);
      return false;
    }

    try {
      const aberta = Playlist.fromJSON(serializada);
      if (aberta.id !== playlist.id) {
        console.error('O ID da playlist no sessionStorage não corresponde à chave.');
        return false;
      }

      const playlists = this.playlistsSubject.value.map((item) =>
        item.id === aberta.id ? aberta : item,
      );
      this.playlistsSubject.next(playlists);
      this.playlistAtualSubject.next(aberta);
      return true;
    } catch (error) {
      console.error(`Não foi possível abrir a playlist "${playlist.nome}".`, error);
      return false;
    }
  }

  tocarPlaylist(playlist: Playlist): boolean {
    const playlistAlvo = this.playlistsSubject.value.find((item) => item.id === playlist.id);
    if (!playlistAlvo) {
      console.warn(`A playlist "${playlist.nome}" não está mais disponível.`);
      return false;
    }

    const fila: MusicaPlayer[] = [];
    for (const musica of playlistAlvo.musicas) {
      const id = getVideoId(musica.Link);
      if (!id) continue;

      fila.push({
        id,
        titulo: musica.Obra,
        artista: musica.Artista,
        link: musica.Link,
      });
    }

    if (!fila.length) {
      console.warn(`A playlist "${playlistAlvo.nome}" não possui músicas reproduzíveis.`);
      return false;
    }
    if (fila.length !== playlistAlvo.musicas.length) {
      console.warn(`Algumas músicas da playlist "${playlistAlvo.nome}" possuem links inválidos e serão ignoradas.`);
    }

    return this.player.playTemporaryQueue(fila);
  }

  listarPlaylists(): void {
    const cache = this.lerCache();
    if (!cache) return;

    const playlists: Playlist[] = [];
    for (const [id, serializada] of Object.entries(cache)) {
      try {
        const playlist = Playlist.fromJSON(serializada);
        if (playlist.id !== id) {
          console.error(`A playlist armazenada com a chave "${id}" possui um ID diferente.`);
          continue;
        }
        playlists.push(playlist);
      } catch (error) {
        console.error(`Não foi possível ler a playlist "${id}".`, error);
      }
    }

    const idAtual = this.playlistAtualSubject.value?.id;
    const playlistAtual = playlists.find((playlist) => playlist.id === idAtual) ?? playlists[0] ?? null;
    this.playlistsSubject.next(playlists);
    this.playlistAtualSubject.next(playlistAtual);
  }

  private converterParaMusica(faixa: MusicaPlayer): Musica {
    return new Musica(faixa.artista ?? '', faixa.titulo, faixa.link);
  }

  private clonarPlaylist(playlist: Playlist, musicas: Musica[]): Playlist {
    return new Playlist(playlist.id, playlist.nome, musicas);
  }

  private substituirPlaylist(atualizada: Playlist): boolean {
    const playlists = this.playlistsSubject.value.map((playlist) =>
      playlist.id === atualizada.id ? atualizada : playlist,
    );
    if (playlists.every((playlist) => playlist.id !== atualizada.id)) return false;

    const playlistAtual = this.playlistAtualSubject.value;
    const playlistAtualizada = playlistAtual?.id === atualizada.id
      ? atualizada
      : playlistAtual;
    return this.atualizarCacheEEstado(playlists, playlistAtualizada);
  }

  private atualizarCacheEEstado(playlists: Playlist[], playlistAtual: Playlist | null): boolean {
    if (!this.salvarCache(playlists)) return false;
    this.playlistsSubject.next(playlists);
    this.playlistAtualSubject.next(playlistAtual);
    return true;
  }

  private salvarCache(playlists: Playlist[]): boolean {
    const dados: Record<string, unknown> = {};
    for (const playlist of playlists) dados[playlist.id] = playlist.toJSON();

    try {
      window.sessionStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(dados));
      return true;
    } catch (error) {
      console.error('Não foi possível salvar as playlists no sessionStorage.', error);
      return false;
    }
  }

  private lerCache(): Record<string, unknown> | null {
    let serializado: string | null;
    try {
      serializado = window.sessionStorage.getItem(PLAYLISTS_STORAGE_KEY);
    } catch (error) {
      console.error('Não foi possível acessar o sessionStorage das playlists.', error);
      return null;
    }
    if (!serializado) return {};

    try {
      const dados: unknown = JSON.parse(serializado);
      if (typeof dados !== 'object' || dados === null || Array.isArray(dados)) {
        throw new Error('O cache de playlists precisa ser um objeto JSON.');
      }
      return dados as Record<string, unknown>;
    } catch (error) {
      console.error('Não foi possível ler o cache de playlists.', error);
      return null;
    }
  }
}

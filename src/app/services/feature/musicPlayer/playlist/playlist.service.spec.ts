import { TestBed } from '@angular/core/testing';
import { Musica } from '../../../../models/musica.model';
import { Playlist } from '../../../../models/playlist.model';
import { CSVService } from '../../../data/spreadsheet/csv.service';
import { PlayerService } from '../player.service';
import { PlaylistService } from './playlist.service';

describe('PlaylistService', () => {
  const cacheKey = 'arquivo-sombrio.playlists';
  let csv: jasmine.SpyObj<CSVService>;
  let player: PlayerService;
  let playlists: PlaylistService;

  beforeEach(() => {
    window.sessionStorage.removeItem(cacheKey);
    window.localStorage.removeItem('arquivo-sombrio.current-queue');
    csv = jasmine.createSpyObj<CSVService>('CSVService', ['exportarCSV']);
    TestBed.configureTestingModule({
      providers: [
        PlayerService,
        PlaylistService,
        { provide: CSVService, useValue: csv },
      ],
    });
    player = TestBed.inject(PlayerService);
    playlists = TestBed.inject(PlaylistService);
  });

  afterEach(() => {
    window.sessionStorage.removeItem(cacheKey);
    window.localStorage.removeItem('arquivo-sombrio.current-queue');
  });

  it('creates a playlist and stores it by its ID', () => {
    const playlist = playlists.criarPlaylist()!;
    const cached = JSON.parse(window.sessionStorage.getItem(cacheKey)!);

    expect(cached[playlist.id]).toEqual(playlist.toJSON());
    expect(playlists.obterPlaylistAtual()?.id).toBe(playlist.id);
    expect(playlists.obterPlaylists()).toEqual([playlist]);
  });

  it('converts playlists to and from JSON', () => {
    const playlist = new Playlist('playlist-id', 'Favoritas', [
      new Musica('Artista', 'Obra', 'https://youtu.be/dQw4w9WgXcQ'),
    ]);

    expect(Playlist.fromJSON(JSON.stringify(playlist))).toEqual(playlist);
  });

  it('adds and removes music from the active playlist by link', () => {
    const playlist = playlists.criarPlaylist()!;
    const musica = new Musica('Artista', 'Obra', 'https://youtu.be/dQw4w9WgXcQ');

    expect(playlists.salvarNaPlaylist(musica)).toBeTrue();
    expect(playlists.obterPlaylistAtual()?.musicas).toEqual([musica]);
    expect(playlists.estaNaPlaylistAtual(musica)).toBeTrue();

    expect(playlists.retirarDaPlaylist(musica, playlist)).toBeTrue();
    expect(playlists.obterPlaylistAtual()?.musicas).toEqual([]);
    expect(playlists.estaNaPlaylistAtual(musica)).toBeFalse();
    expect(JSON.parse(window.sessionStorage.getItem(cacheKey)!)[playlist.id].musicas).toEqual([]);
  });

  it('removes music from the specified playlist without changing the active playlist', () => {
    const origem = playlists.criarPlaylist()!;
    const playlistAtiva = playlists.criarPlaylist()!;
    const musica = new Musica('Artista', 'Obra', 'https://youtu.be/dQw4w9WgXcQ');
    playlists.adicionarEmPlaylist(musica, origem);

    expect(playlists.retirarDaPlaylist(musica, origem)).toBeTrue();

    expect(playlists.obterPlaylists().find((playlist) => playlist.id === origem.id)?.musicas)
      .toEqual([]);
    expect(playlists.obterPlaylistAtual()?.id).toBe(playlistAtiva.id);
  });

  it('adds music to a selected playlist without changing the active playlist', () => {
    const destino = playlists.criarPlaylist()!;
    const playlistAtiva = playlists.criarPlaylist()!;
    const musica = new Musica('Artista', 'Obra', 'https://youtu.be/dQw4w9WgXcQ');

    expect(playlists.adicionarEmPlaylist(musica, destino)).toBeTrue();

    expect(playlists.obterPlaylists().find((playlist) => playlist.id === destino.id)?.musicas)
      .toEqual([musica]);
    expect(playlists.obterPlaylistAtual()?.id).toBe(playlistAtiva.id);
  });

  it('loads the opened playlist into the player queue', () => {
    const playlist = playlists.criarPlaylist()!;
    const musica = new Musica('Artista', 'Obra', 'https://youtu.be/dQw4w9WgXcQ');
    playlists.salvarNaPlaylist(musica);

    player.playQueue([{
      id: 'old-track',
      titulo: 'Old track',
      link: 'https://youtu.be/9bZkp7q19f0',
    }], 0);

    expect(playlists.abrirPlaylist(playlist)).toBeTrue();
    expect(player.queue()).toEqual([{
      id: 'dQw4w9WgXcQ',
      titulo: 'Obra',
      artista: 'Artista',
      link: musica.Link,
    }]);
    expect(player.current()?.link).toBe(musica.Link);
  });

  it('saves the player queue in a new playlist and exports it as CSV data', () => {
    const link = 'https://youtu.be/dQw4w9WgXcQ';
    player.playQueue([{
      id: 'dQw4w9WgXcQ',
      titulo: 'Obra',
      artista: 'Artista',
      link,
    }], 0);

    const playlist = playlists.salvarPlaylist()!;
    expect(playlist.musicas).toEqual([new Musica('Artista', 'Obra', link)]);
    expect(playlists.exportarPlaylist()).toBeTrue();
    expect(csv.exportarCSV).toHaveBeenCalledWith('Nova playlist', {
      colunas: ['Artista', 'Obra', 'Link'],
      linhas: [{ Artista: 'Artista', Obra: 'Obra', Link: link }],
    });
  });

  it('renames, reloads, opens, and deletes cached playlists', () => {
    const playlist = playlists.criarPlaylist()!;
    expect(playlists.renomearPlaylist('Favoritas')).toBeTrue();
    expect(Playlist.fromJSON(JSON.parse(window.sessionStorage.getItem(cacheKey)!)[playlist.id]).nome)
      .toBe('Favoritas');

    playlists.listarPlaylists();
    expect(playlists.abrirPlaylist(playlists.obterPlaylists()[0])).toBeTrue();
    expect(playlists.obterPlaylistAtual()?.nome).toBe('Favoritas');
    expect(playlists.deletarPlaylist(playlist)).toBeTrue();
    expect(playlists.obterPlaylists()).toEqual([]);
    expect(playlists.obterPlaylistAtual()).toBeNull();
  });
});

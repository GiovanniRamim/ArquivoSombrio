import { AfterViewInit, Component, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SubsectionsComponent, ItemSubsecao, AcaoSubsecao } from '../subsections/subsections.component';
import { DataService } from '../../services/data.service';
import { getVideoId, PlayerService } from '../../services/player.service';
import { ModalDragService } from '../../services/modal-drag.service';
import { Musica } from '../../models/musica.model';
import { Playlist } from '../../models/playlist.model';
import { PlaylistService } from '../../services/playlist.service';

@Component({
  selector: 'app-player-bar',
  standalone: true,
  imports: [SubsectionsComponent],
  templateUrl: './player-bar.component.html',
  styleUrls: ['./player-bar.component.css']
})
export class PlayerBarComponent implements AfterViewInit {
  player = inject(PlayerService);
  private readonly playlistService = inject(PlaylistService);
  private dataService = inject(DataService);
  private readonly arrasteModal = inject(ModalDragService);
  readonly playlists = toSignal(this.playlistService.playlists, { initialValue: [] });
  readonly playlistAtual = toSignal(this.playlistService.playlistAtual, { initialValue: null });
  @ViewChild('videoModal') private videoModal?: ElementRef<HTMLElement>;
  @ViewChild('playlistModal') private playlistModal?: ElementRef<HTMLElement>;
  @ViewChild('playlistsModal') private playlistsModal?: ElementRef<HTMLElement>;
  /** Controla se o slider de volume está visível. */
  volumeAberto = false;
  videoAberto = false;
  playlistAberta = false;
  playlistsAberta = false;
  modalLeft: number | null = null;
  modalTop: number | null = null;
  playlistModalLeft: number | null = null;
  playlistModalTop: number | null = null;
  playlistsModalLeft: number | null = null;
  playlistsModalTop: number | null = null;
  carregandoAleatorias = false;
  mensagemAleatorias = '';
  mensagemPlaylists = '';

  private readonly caminhoCatalogo = 'assets/musica.csv';
  private catalogoMusical: Record<string, string>[] | null = null;
  private catalogoPromise: Promise<Record<string, string>[]> | null = null;
  private titulosPorVideo = new Map<string, string>();

  ngAfterViewInit() {
    this.player.init('yt-player');
  }

  fmt(s: number): string {
    const m = Math.floor(s / 60);
    const sec = String(Math.floor(s % 60)).padStart(2, '0');
    return `${m}:${sec}`;
  }

  get tituloVideo(): string {
    return this.player.current()?.titulo || 'Vídeo da música atual';
  }

  get itensFila(): ItemSubsecao[] {
    const atual = this.player.index();
    return this.player.queue().map((musica, indice) => ({
      rotulo: musica.titulo || this.titulosPorVideo.get(getVideoId(musica.link) ?? '') || musica.link,
      ativo: indice === atual,
    }));
  }

  get musicaAtualNaPlaylist(): boolean {
    const atual = this.player.current();
    return atual ? this.playlistService.estaNaPlaylistAtual(this.converterMusica(atual)) : false;
  }

  get rotuloMusicaAtualNaPlaylist(): string {
    return this.musicaAtualNaPlaylist ? 'Retirar da playlist atual' : 'Adicionar à playlist atual';
  }

  get iconeMusicaAtualNaPlaylist(): string {
    return this.musicaAtualNaPlaylist ? '−' : '＋';
  }

  get musicaAtualSemPlaylist(): boolean {
    return !this.player.current() || !this.playlistAtual();
  }

  abrirPlaylist(): void {
    this.playlistAberta = true;
    void this.carregarCatalogo().catch((error: unknown) => {
      console.error('Não foi possível carregar os nomes das músicas da playlist.', error);
      this.mensagemAleatorias = 'Não foi possível carregar os nomes das músicas.';
    });
  }

  fecharPlaylist(): void {
    this.playlistAberta = false;
    this.arrasteModal.parar('playlist');
    this.playlistModalLeft = null;
    this.playlistModalTop = null;
  }

  abrirPlaylistsModal(): void {
    this.playlistService.listarPlaylists();
    this.playlistsAberta = true;
    this.mensagemPlaylists = '';
  }

  fecharPlaylistsModal(): void {
    this.playlistsAberta = false;
    this.arrasteModal.parar('playlists');
    this.playlistsModalLeft = null;
    this.playlistsModalTop = null;
  }

  criarPlaylist(): void {
    const playlist = this.playlistService.criarPlaylist();
    this.mensagemPlaylists = playlist
      ? `Playlist "${playlist.nome}" criada e aberta.`
      : 'Não foi possível criar a playlist.';
  }

  salvarFilaComoPlaylist(): void {
    const playlist = this.playlistService.salvarPlaylist();
    this.mensagemPlaylists = playlist
      ? `Fila salva como "${playlist.nome}".`
      : 'Não foi possível salvar a fila como playlist.';
  }

  abrirPlaylistSalva(playlist: Playlist): void {
    this.mensagemPlaylists = this.playlistService.abrirPlaylist(playlist)
      ? `Playlist "${playlist.nome}" aberta.`
      : 'Não foi possível abrir a playlist.';
  }

  renomearPlaylistSalva(playlist: Playlist): void {
    const nome = window.prompt('Novo nome da playlist:', playlist.nome);
    if (nome === null) return;
    this.mensagemPlaylists = this.playlistService.renomearPlaylist(nome, playlist)
      ? 'Playlist renomeada.'
      : 'Informe um nome válido para a playlist.';
  }

  exportarPlaylistSalva(playlist: Playlist): void {
    this.mensagemPlaylists = this.playlistService.exportarPlaylist(playlist)
      ? `Exportando "${playlist.nome}".`
      : 'Não foi possível exportar a playlist.';
  }

  deletarPlaylistSalva(playlist: Playlist): void {
    this.mensagemPlaylists = this.playlistService.deletarPlaylist(playlist)
      ? `Playlist "${playlist.nome}" deletada.`
      : 'Não foi possível deletar a playlist.';
  }

  exportarPlaylistAtual(): void {
    this.playlistService.exportarPlaylists();
  }

  alternarMusicaAtualNaPlaylist(): void {
    const atual = this.player.current();
    if (!atual) return;
    this.playlistService.alternarMusicaNaPlaylist(this.converterMusica(atual));
  }

  alternarMusicaDaFilaNaPlaylist(indice: number): void {
    const musica = this.player.queue()[indice];
    if (musica) this.playlistService.alternarMusicaNaPlaylist(this.converterMusica(musica));
  }

  private converterMusica(musica: { artista?: string; titulo: string; link: string }): Musica {
    return new Musica(musica.artista ?? '', musica.titulo, musica.link);
  }

  private carregarCatalogo(): Promise<Record<string, string>[]> {
    if (this.catalogoMusical) return Promise.resolve(this.catalogoMusical);
    if (!this.catalogoPromise) {
      this.catalogoPromise = this.dataService.extrair(this.caminhoCatalogo)
        .then(({ linhas }) => {
          this.catalogoMusical = linhas;
          for (const musica of linhas) {
            const id = getVideoId(musica['Link'] ?? '');
            const titulo = (musica['Obra'] ?? musica['Nome'] ?? '').trim();
            if (id && titulo && !this.titulosPorVideo.has(id)) this.titulosPorVideo.set(id, titulo);
          }
          return linhas;
        })
        .catch((error: unknown) => {
          this.catalogoPromise = null;
          throw error;
        });
    }
    return this.catalogoPromise;
  }

  tocarDaFila = (indice: number): void => {
    this.player.playQueue(this.player.queue(), indice);
  };

  removerDaFila = (indice: number): void => {
    this.player.removerDaFila(indice);
  };

  moverItem = (indice: number, para: number): void => {
    this.player.moverNaFila(indice, para);
  };

  acoesItemPlaylist: AcaoSubsecao[] = [
    { icone: '▶', rotulo: 'Tocar', executar: (indice) => this.tocarDaFila(indice) },
    { icone: '✖', rotulo: 'Remover da playlist', executar: (indice) => this.removerDaFila(indice) },
  ];

  acoesMenuPlaylist: AcaoSubsecao[] = [
    {
      icone: (indice) => this.playlistService.estaNaPlaylistAtual(
        this.converterMusica(this.player.queue()[indice]),
      ) ? '−' : '＋',
      rotulo: (indice) => this.playlistService.estaNaPlaylistAtual(
        this.converterMusica(this.player.queue()[indice]),
      ) ? 'Retirar da playlist atual' : 'Adicionar à playlist atual',
      executar: (indice) => this.alternarMusicaDaFilaNaPlaylist(indice),
      desabilitada: () => !this.playlistAtual(),
    },
    { icone: '⤒', rotulo: 'Mover para o topo', executar: (indice) => this.moverItem(indice, 0) },
    { icone: '↑', rotulo: 'Mover para cima', executar: (indice) => this.moverItem(indice, indice - 1) },
    { icone: '↓', rotulo: 'Mover para baixo', executar: (indice) => this.moverItem(indice, indice + 1) },
    { icone: '⤓', rotulo: 'Mover para o fim', executar: (indice) => this.moverItem(indice, this.player.queue().length - 1) },
  ];

  reordenarFila(evento: { de: number; para: number }): void {
    this.moverItem(evento.de, evento.para);
  }

  adicionarCincoAleatorias = async (): Promise<void> => {
    if (this.carregandoAleatorias) return;
    this.carregandoAleatorias = true;
    this.mensagemAleatorias = '';

    try {
      const catalogo = await this.carregarCatalogo();
      const idsDisponiveis = new Set(
        this.player.queue()
          .map((musica) => getVideoId(musica.link))
          .filter((id): id is string => id !== undefined),
      );
      const candidatas = catalogo.flatMap((musica) => {
        const link = (musica['Link'] ?? '').trim();
        const id = getVideoId(link);
        if (!id || idsDisponiveis.has(id)) return [];
        idsDisponiveis.add(id);
        return [{
          link,
          titulo: (musica['Obra'] ?? musica['Nome'] ?? '').trim(),
          artista: (musica['Artista'] ?? '').trim(),
        }];
      });

      for (let i = candidatas.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidatas[i], candidatas[j]] = [candidatas[j], candidatas[i]];
      }

      let adicionadas = 0;
      for (const musica of candidatas.slice(0, 5)) {
        if (this.player.adicionarNaFila(musica.link, musica)) adicionadas++;
      }

      this.mensagemAleatorias = adicionadas === 5
        ? '5 músicas aleatórias adicionadas.'
        : adicionadas > 0
          ? `Só havia ${adicionadas} músicas novas disponíveis.`
          : 'Não há músicas novas disponíveis para adicionar.';
    } catch (error) {
      console.error('Não foi possível carregar músicas aleatórias para a playlist.', error);
      this.mensagemAleatorias = 'Não foi possível carregar as músicas aleatórias.';
    } finally {
      this.carregandoAleatorias = false;
    }
  };

  abrirVideo(): void {
    this.videoAberto = true;
    this.atualizarTamanhoVideo();
  }

  fecharVideo(): void {
    this.videoAberto = false;
    this.arrasteModal.parar('video');
    this.modalLeft = null;
    this.modalTop = null;
  }

  iniciarArraste(event: PointerEvent): void {
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest('button'))) return;
    const modal = this.videoModal?.nativeElement;
    if (!modal) return;

    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const bounds = modal.getBoundingClientRect();
    this.modalLeft = bounds.left;
    this.modalTop = bounds.top;
    this.arrasteModal.iniciar({
      modal: 'video',
      offsetX: event.clientX - bounds.left,
      offsetY: event.clientY - bounds.top,
    });
    event.preventDefault();
  }

  iniciarArrastePlaylist(event: PointerEvent): void {
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest('button'))) return;
    const modal = this.playlistModal?.nativeElement;
    if (!modal) return;

    const bounds = modal.getBoundingClientRect();
    this.playlistModalLeft = bounds.left;
    this.playlistModalTop = bounds.top;
    this.arrasteModal.iniciar({
      modal: 'playlist',
      offsetX: event.clientX - bounds.left,
      offsetY: event.clientY - bounds.top,
    });
    event.preventDefault();
  }

  iniciarArrastePlaylists(event: PointerEvent): void {
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest('button'))) return;
    const modal = this.playlistsModal?.nativeElement;
    if (!modal) return;

    const bounds = modal.getBoundingClientRect();
    this.playlistsModalLeft = bounds.left;
    this.playlistsModalTop = bounds.top;
    this.arrasteModal.iniciar({
      modal: 'playlists',
      offsetX: event.clientX - bounds.left,
      offsetY: event.clientY - bounds.top,
    });
    event.preventDefault();
  }

  @HostListener('document:pointermove', ['$event'])
  moverModal(event: PointerEvent): void {
    const arraste = this.arrasteModal.atual;
    if (!arraste) return;

    const modal = arraste.modal === 'video'
      ? this.videoModal?.nativeElement
      : arraste.modal === 'playlist'
        ? this.playlistModal?.nativeElement
        : this.playlistsModal?.nativeElement;

    if (!modal) {
      this.arrasteModal.parar(arraste.modal);
      return;
    }

    const bounds = modal.getBoundingClientRect();
    const maxLeft = Math.max(0, window.innerWidth - bounds.width);
    const maxTop = Math.max(0, window.innerHeight - bounds.height);
    const left = Math.min(maxLeft, Math.max(0, event.clientX - arraste.offsetX));
    const top = Math.min(maxTop, Math.max(0, event.clientY - arraste.offsetY));

    if (arraste.modal === 'video') {
      this.modalLeft = left;
      this.modalTop = top;
    } else if (arraste.modal === 'playlist') {
      this.playlistModalLeft = left;
      this.playlistModalTop = top;
    } else {
      this.playlistsModalLeft = left;
      this.playlistsModalTop = top;
    }
  }

  @HostListener('document:pointerup')
  pararArraste(): void {
    this.arrasteModal.parar();
  }

  @HostListener('window:resize')
  redimensionarModal(): void {
    if (this.videoAberto) {
      this.atualizarTamanhoVideo();
      this.moverModalParaDentroDaJanela();
    }
    if (this.playlistAberta) this.moverPlaylistModalParaDentroDaJanela();
    if (this.playlistsAberta) this.moverPlaylistsModalParaDentroDaJanela();
  }

  private atualizarTamanhoVideo(): void {
    const width = Math.min(640, Math.max(200, window.innerWidth - 32));
    const height = Math.max(200, Math.round(width * 9 / 16));
    this.player.setVideoSize(width, height);
  }

  private moverModalParaDentroDaJanela(): void {
    if (this.modalLeft === null || this.modalTop === null) return;
    const bounds = this.videoModal?.nativeElement.getBoundingClientRect();
    if (!bounds) return;

    this.modalLeft = Math.min(Math.max(0, window.innerWidth - bounds.width), this.modalLeft);
    this.modalTop = Math.min(Math.max(0, window.innerHeight - bounds.height), this.modalTop);
  }

  private moverPlaylistModalParaDentroDaJanela(): void {
    if (this.playlistModalLeft === null || this.playlistModalTop === null) return;
    const bounds = this.playlistModal?.nativeElement.getBoundingClientRect();
    if (!bounds) return;

    this.playlistModalLeft = Math.min(Math.max(0, window.innerWidth - bounds.width), this.playlistModalLeft);
    this.playlistModalTop = Math.min(Math.max(0, window.innerHeight - bounds.height), this.playlistModalTop);
  }

  private moverPlaylistsModalParaDentroDaJanela(): void {
    if (this.playlistsModalLeft === null || this.playlistsModalTop === null) return;
    const bounds = this.playlistsModal?.nativeElement.getBoundingClientRect();
    if (!bounds) return;

    this.playlistsModalLeft = Math.min(Math.max(0, window.innerWidth - bounds.width), this.playlistsModalLeft);
    this.playlistsModalTop = Math.min(Math.max(0, window.innerHeight - bounds.height), this.playlistsModalTop);
  }
}
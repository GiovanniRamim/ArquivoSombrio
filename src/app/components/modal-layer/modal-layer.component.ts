import { AfterViewInit, Component, HostListener, ViewChild, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ModalComponent } from '../../ui/components/modal/modal.component';
import { MusicPlayerComponent } from '../../ui/features/music-player/music-player.component';
import { PlaylistComponent } from '../../ui/features/playlist/playlist.component';
import { QueueComponent } from '../../ui/features/queue/queue.component';
import { Musica } from '../../models/musica.model';
import { PlayerService } from '../../services/feature/musicPlayer/player.service';
import { PlaylistService } from '../../services/feature/musicPlayer/playlist/playlist.service';

@Component({
  selector: 'app-modal-layer',
  standalone: true,
  imports: [ModalComponent, MusicPlayerComponent, PlaylistComponent, QueueComponent],
  templateUrl: './modal-layer.component.html',
  styleUrls: ['./modal-layer.component.css']
})
export class ModalLayerComponent implements AfterViewInit {
  player = inject(PlayerService);
  private readonly playlistService = inject(PlaylistService);
  readonly playlistAtual = toSignal(this.playlistService.playlistAtual, { initialValue: null });

  @ViewChild('playerModal') private playerModal?: ModalComponent;
  @ViewChild('videoModal') private videoModal?: ModalComponent;
  @ViewChild('filaModal') private filaModal?: ModalComponent;
  @ViewChild('playlistsModal') private playlistsModal?: ModalComponent;

  /** Controla se o slider de volume está visível. */
  volumeAberto = false;

  get playerAberto(): boolean {
    return this.playerModal?.aberto ?? false;
  }

  get videoAberto(): boolean {
    return this.videoModal?.aberto ?? false;
  }

  get filaAberta(): boolean {
    return this.filaModal?.aberto ?? false;
  }

  get playlistsAberta(): boolean {
    return this.playlistsModal?.aberto ?? false;
  }

  ngAfterViewInit() {
    this.player.init('yt-player');
  }

  abrirPlayer(): void {
    this.playerModal?.abrir();
  }

  fecharPlayer(): void {
    this.playerModal?.fechar();
  }

  get tituloVideo(): string {
    return this.player.current()?.titulo || 'Vídeo da música atual';
  }

  abrirFila(): void {
    this.filaModal?.abrir();
  }

  fecharFila(): void {
    this.filaModal?.fechar();
  }

  abrirPlaylists(): void {
    this.playlistsModal?.abrir();
  }

  fecharPlaylists(): void {
    this.playlistsModal?.fechar();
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

  alternarMusicaAtualNaPlaylist(): void {
    const atual = this.player.current();
    if (!atual) return;
    this.playlistService.alternarMusicaNaPlaylist(this.converterMusica(atual));
  }

  private converterMusica(musica: { artista?: string; titulo: string; link: string }): Musica {
    return new Musica(musica.artista ?? '', musica.titulo, musica.link);
  }

  abrirVideo(): void {
    this.videoModal?.abrir();
    this.atualizarTamanhoVideo();
  }

  fecharVideo(): void {
    this.videoModal?.fechar();
  }

  @HostListener('window:resize')
  redimensionarModal(): void {
    if (this.videoAberto) this.atualizarTamanhoVideo();
  }

  private atualizarTamanhoVideo(): void {
    const width = Math.min(640, Math.max(200, window.innerWidth - 32));
    const height = Math.max(200, Math.round(width * 9 / 16));
    this.player.setVideoSize(width, height);
  }
}

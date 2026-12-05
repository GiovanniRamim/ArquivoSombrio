import { Component, ElementRef, QueryList, ViewChildren, inject } from '@angular/core';
import { TabelaComponent } from '../../ui/components/tabela/tabela.component';
import { Musica } from '../../models/musica.model';
import { PlaylistService } from '../../services/feature/musicPlayer/playlist/playlist.service';
import { QueueService } from '../../services/feature/musicPlayer/queue/queue.service';
import { ModalComponent } from '../../ui/components/modal/modal.component';
import { PlaylistComponent } from '../../ui/feature/playlist/playlist.component';
import { MusicPlayerComponent } from '../../ui/feature/music-player/music-player.component';
import { QueueComponent } from '../../ui/feature/queue/queue.component';
import { WmpButtonComponent } from '../../ui/components/button/button.component';
import { WmpButtonDirective } from '../../directives/feature/modalButton.directive';
import { PlayDirective } from '../../directives/feature/musicplayer/play.directive';

@Component({
  selector: 'app-musica',
  standalone: true,
  imports: [
    TabelaComponent, 
    ModalComponent, 
    PlaylistComponent, 
    MusicPlayerComponent,
    QueueComponent,
    WmpButtonDirective,
    WmpButtonComponent,
    PlayDirective
  ],
  templateUrl: './musica.component.html',
  styleUrl: './musica.component.css',
})
export class MusicaComponent {
  @ViewChildren('aba', { read: ElementRef }) private botoesAbas?: QueryList<ElementRef<HTMLElement>>;

  caminho = 'assets/musica.csv';
  abaSelecionada: 'playlists' | 'fila' = 'playlists';
  private readonly queueService = inject(QueueService);
  private readonly playlistService = inject(PlaylistService);

  selecionarAba(aba: 'playlists' | 'fila'): void {
    this.abaSelecionada = aba;
  }

  navegarAbas(event: KeyboardEvent, aba: 'playlists' | 'fila'): void {
    let indice: number;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowLeft':
        indice = aba === 'playlists' ? 1 : 0;
        break;
      case 'Home':
        indice = 0;
        break;
      case 'End':
        indice = 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    this.abaSelecionada = indice === 0 ? 'playlists' : 'fila';
    this.botoesAbas?.get(indice)?.nativeElement.querySelector('button')?.focus();
  }

  tocar(musica: Record<string, string>): void {
    const link = musica['Link'];
    if (!link) return;

    this.queueService.playMusicInQueue(link, {
      titulo: musica['Obra'] ?? musica['Nome'],
      artista: musica['Artista'],
    });
  }

  acessarNoYoutube(musica: Record<string, string>): void {
    const link = musica['Link'];
    if (link) window.open(link, '_blank', 'noopener');
  }

  adicionarNaFila(musica: Record<string, string>): void {
    const link = musica['Link'];
    if (!link) return;

    this.queueService.adicionarNaFila(link, {
      titulo: musica['Obra'] ?? musica['Nome'],
      artista: musica['Artista'],
    });
  }

  alternarNaPlaylistAtual(musica: Record<string, string>): void {
    this.playlistService.alternarMusicaNaPlaylist(this.converterMusica(musica));
  }

  private converterMusica(musica: Record<string, string>): Musica {
    return new Musica(
      musica['Artista'] ?? '',
      musica['Obra'] ?? musica['Nome'] ?? '',
      musica['Link'] ?? '',
    );
  }

  rotuloPlaylistAtual(musica: Record<string, string>): string {
    return this.playlistService.estaNaPlaylistAtual(this.converterMusica(musica))
      ? 'Retirar da playlist atual'
      : 'Adicionar à playlist atual';
  }

  iconePlaylistAtual(musica: Record<string, string>): string {
    return this.playlistService.estaNaPlaylistAtual(this.converterMusica(musica)) ? '−' : '＋';
  }

  podeAdicionarNaPlaylistAtual(): boolean {
    return !!this.playlistService.obterPlaylistAtual();
  }
}

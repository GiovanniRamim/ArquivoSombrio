import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Musica } from '../../../models/musica.model';
import { Playlist } from '../../../models/playlist.model';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { PlaylistService } from '../../../services/feature/musicPlayer/playlist/playlist.service';
import { ButtonComponent } from '../../components/button/button.component';
import { PlayDirective } from '../../../directives/feature/play.directive';
import { AdicionarAFilaDirective } from '../../../directives/feature/adicionarFila.directive';
import { OpenModalDirective } from '../../../directives/feature/open-modal.directive';
import { PlaylistSelectorComponent } from '../playlistSelector/playlist-selector.component';

@Component({
  selector: 'app-music-player',
  standalone: true,
  imports: [
    ButtonComponent,
    PlayDirective,
    AdicionarAFilaDirective,
    OpenModalDirective,
    PlaylistSelectorComponent,
  ],
  templateUrl: './music-player.component.html',
  styleUrl: './music-player.component.css'
})
export class MusicPlayerComponent {
  player = inject(PlayerService);
  private readonly playlistService = inject(PlaylistService);
  readonly playlists = toSignal(this.playlistService.playlists, {
    initialValue: [] as Playlist[],
  });

  /** Música atual no formato do model Musica, usada pelo botão play. */
  readonly musicaAtual = computed(() => {
    const m = this.player.current();
    return m ? new Musica(m.artista ?? '', m.titulo, m.link) : null;
  });

  adicionarEmPlaylist(playlist: Playlist, modal: OpenModalDirective): void {
    const musica = this.musicaAtual();
    if (!musica?.Link.trim()) return;

    if (this.playlistService.adicionarEmPlaylist(musica, playlist)) {
      modal.fechar();
    }
  }

  fmt(s: number): string {
    const m = Math.floor(s / 60);
    const sec = String(Math.floor(s % 60)).padStart(2, '0');
    return `${m}:${sec}`;
  }
}

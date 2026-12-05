import { Component, Input, computed, inject } from '@angular/core';
import { Musica } from '../../../models/musica.model';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { QueueService } from '../../../services/feature/musicPlayer/queue/queue.service';
import { WmpButtonComponent } from '../../components/button/button.component';
import { PlayDirective } from '../../../directives/feature/musicplayer/play.directive';
import { AdicionarAFilaDirective } from '../../../directives/feature/adicionarFila.directive';
import { PlaylistAdicionarDirective } from '../../../directives/feature/playlist/playlistAdicionar.directive';
import { SongTitleDirective } from '../../../directives/feature/musicplayer/song-title.directive';
import { SongCurrentTimeDirective } from '../../../directives/feature/musicplayer/song-current-time.directive';
import { SongTotalTimeDirective } from '../../../directives/feature/musicplayer/song-total-time.directive';
import { YoutubeBtnDirective } from '../../../directives/feature/musicplayer/youtube-btn.directive';

@Component({
  selector: 'app-music-player',
  standalone: true,
  imports: [
    WmpButtonComponent,
    PlayDirective,
    AdicionarAFilaDirective,
    PlaylistAdicionarDirective,
    SongTitleDirective,
    SongCurrentTimeDirective,
    SongTotalTimeDirective,
    YoutubeBtnDirective
  ],
  templateUrl: './music-player.component.html',
  styleUrl: './music-player.component.css'
})
export class MusicPlayerComponent {
  @Input() mostrarYoutubeBtn = true;

  player = inject(PlayerService);
  queue = inject(QueueService);

  /** Música atual no formato do model Musica, usada pelo botão play. */
  readonly musicaAtual = computed(() => {
    const m = this.player.current();
    return m ? new Musica(m.artista ?? '', m.titulo, m.link) : null;
  });

}

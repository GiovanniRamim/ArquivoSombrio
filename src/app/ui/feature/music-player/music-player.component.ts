import { Component, computed, inject } from '@angular/core';
import { Musica } from '../../../models/musica.model';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { QueueService } from '../../../services/feature/musicPlayer/queue/queue.service';
import { ButtonComponent } from '../../components/button/button.component';
import { PlayDirective } from '../../../directives/feature/musicplayer/play.directive';
import { AdicionarAFilaDirective } from '../../../directives/feature/adicionarFila.directive';
import { PlaylistAdicionarDirective } from '../../../directives/feature/playlist/playlistAdicionar.directive';

@Component({
  selector: 'app-music-player',
  standalone: true,
  imports: [
    ButtonComponent,
    PlayDirective,
    AdicionarAFilaDirective,
    PlaylistAdicionarDirective,
  ],
  templateUrl: './music-player.component.html',
  styleUrl: './music-player.component.css'
})
export class MusicPlayerComponent {
  player = inject(PlayerService);
  queue = inject(QueueService);

  /** Música atual no formato do model Musica, usada pelo botão play. */
  readonly musicaAtual = computed(() => {
    const m = this.player.current();
    return m ? new Musica(m.artista ?? '', m.titulo, m.link) : null;
  });

  fmt(s: number): string {
    const m = Math.floor(s / 60);
    const sec = String(Math.floor(s % 60)).padStart(2, '0');
    return `${m}:${sec}`;
  }
}

import { Directive, forwardRef, inject, input, signal } from '@angular/core';
import { Musica } from '../../../../models/musica.model';
import { Playlist } from '../../../../models/playlist.model';
import { PlaylistService } from '../../../../services/feature/musicPlayer/playlist/playlist.service';
import { AcaoBotao, DIRECTIVE_BUTTON } from '../../../components/button/directive-button.token';

@Directive({
  selector: '[playlistRemover]',
  standalone: true,
  providers: [
    {
      provide: DIRECTIVE_BUTTON,
      useExisting: forwardRef(() => PlaylistRemoverDirective),
      multi: true,
    },
  ],
})
export class PlaylistRemoverDirective implements AcaoBotao {
  private readonly playlistService = inject(PlaylistService);

  readonly musica = input<Musica | null>(null);
  readonly playlist = input<Playlist | null>(null);
  readonly icone = signal('−');

  onClick(): boolean {
    const musica = this.musica();
    const playlist = this.playlist();
    if (!musica || !playlist) return false;

    return this.playlistService.retirarDaPlaylist(musica, playlist);
  }
}

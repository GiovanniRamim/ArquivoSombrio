import { Directive, forwardRef, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Musica } from '../../../../models/musica.model';
import { Playlist } from '../../../../models/playlist.model';
import { PlaylistService } from '../../../../services/feature/musicPlayer/playlist/playlist.service';
import { DIRECTIVE_BUTTON } from '../../../components/button/directive-button.token';
import { OpenModalDirective } from '../open-modal.directive';

@Directive({
  selector: '[adicionarPlaylist]',
  exportAs: 'adicionarPlaylist',
  standalone: true,
  providers: [
    {
      provide: DIRECTIVE_BUTTON,
      useExisting: forwardRef(() => PlaylistAdicionarDirective),
      multi: true,
    },
  ],
})
export class PlaylistAdicionarDirective extends OpenModalDirective {
  private readonly playlistService = inject(PlaylistService);

  readonly musica = input<Musica | null>(null);
  readonly playlists = toSignal(this.playlistService.playlists, {
    initialValue: [] as Playlist[],
  });
  override readonly icone = signal('♫');

  override onClick(): boolean {
    if (!this.musica()?.Link.trim()) return false;

    this.aberto.set(true);
    return true;
  }

  selecionarPlaylist(playlist: Playlist): boolean {
    const musica = this.musica();
    if (!musica) return false;

    const salva = this.playlistService.adicionarEmPlaylist(musica, playlist);
    if (salva) this.fechar();

    return salva;
  }
}

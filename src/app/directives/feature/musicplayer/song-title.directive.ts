import { Directive, computed, inject } from '@angular/core';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { formatarDuracao } from '../../../utils/format-duration';

@Directive({
  selector: '[song-title]',
  standalone: true,
  host: {
    '[textContent]': 'texto()',
  },
})
export class SongTitleDirective {
  private readonly player = inject(PlayerService);

  readonly texto = computed(() => {
    const musica = this.player.current();
    if (!musica) return 'Nenhuma música';

    const artista = musica.artista?.trim();
    const titulo = musica.titulo.trim() || 'Música sem título';
    const duracao = formatarDuracao(this.player.duration());

    return `${artista ? `${artista} - ` : ''}${titulo} (${duracao})`;
  });
}

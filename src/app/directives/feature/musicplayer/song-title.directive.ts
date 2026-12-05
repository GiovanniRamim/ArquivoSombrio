import { Directive, computed, inject } from '@angular/core';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';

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
    const duracao = this.formatarDuracao(this.player.duration());

    return `${artista ? `${artista} - ` : ''}${titulo} (${duracao})`;
  });

  private formatarDuracao(segundos: number): string {
    const duracaoValida = Number.isFinite(segundos) && segundos >= 0 ? segundos : 0;
    const minutos = Math.floor(duracaoValida / 60);
    const segundosRestantes = String(Math.floor(duracaoValida % 60)).padStart(2, '0');
    return `${minutos}:${segundosRestantes}`;
  }
}

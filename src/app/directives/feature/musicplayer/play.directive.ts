import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { Musica } from '../../../models/musica.model';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { QueueService } from '../../../services/feature/musicPlayer/queue/queue.service';
import { AcaoBotao, DIRECTIVE_BUTTON } from '../../../ui/components/button/directive-button.token';

@Directive({
  selector: '[play]',
  standalone: true,
  providers: [
    { provide: DIRECTIVE_BUTTON, useExisting: forwardRef(() => PlayDirective), multi: true },
  ],
})
export class PlayDirective implements AcaoBotao {
  private readonly player = inject(PlayerService);
  private readonly queue = inject(QueueService);

  /** Música do botão. Sem música: o ícone nunca alterna e a ação não faz nada. */
  readonly musica = input<Musica | null>(null);

  /** Alterna ▶ / ⏸ somente quando a música é a atual e está tocando. */
  readonly icone = computed(() => {
    const link = this.musica()?.Link ?? '';
    // o guard !link evita que um link vazio case com "nada carregado"
    const ehAtual = !!link && this.player.isCurrent(link);
    return ehAtual && this.player.playing() ? '⏸' : '▶';
  });

  /** Executa a ação do botão (tocar a música). Chamado pelo ButtonComponent no clique. */
  onClick(): boolean {
    const m = this.musica();
    if (!m?.Link) return false;
    return this.queue.playMusicInQueue(m.Link, { titulo: m.Obra, artista: m.Artista });
  }
}

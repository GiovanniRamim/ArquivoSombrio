import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { Musica } from '../../../models/musica.model';
import { PlayerService } from '../../../services/player.service';
import { AcaoBotao, DIRECTIVE_BUTTON } from '../../components/button/directive-button.token';

@Directive({
  selector: '[adicionar]',
  standalone: true,
  providers: [
    { provide: DIRECTIVE_BUTTON, useExisting: forwardRef(() => AdicionarDirective), multi: true },
  ],
})
export class AdicionarDirective implements AcaoBotao {
  private readonly player = inject(PlayerService);

  /** Música do botão. Sem música: a ação não faz nada. */
  readonly musica = input<Musica | null>(null);

  /** Mostra "-" se a música já estiver na fila, "+" caso contrário. */
  readonly icone = computed(() =>
    this.player.estaNaLista(this.musica()?.Link ?? '') ? '-' : '+'
  );

  /** Adiciona à fila se não estiver; remove se já estiver. */
  onClick(): boolean {
    const m = this.musica();
    if (!m?.Link) return false;

    const indice = this.player.indiceNaFila(m.Link);
    if (indice >= 0) {
      this.player.removerDaFila(indice);
      return true;
    }
    return this.player.adicionarNaFila(m.Link, { titulo: m.Obra, artista: m.Artista });
  }
}

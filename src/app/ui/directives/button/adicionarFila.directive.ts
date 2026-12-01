import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { Musica } from '../../../models/musica.model';
import { QueueService } from '../../../services/feature/musicPlayer/queue/queue.service';
import { AcaoBotao, DIRECTIVE_BUTTON } from '../../components/button/directive-button.token';

@Directive({
  selector: '[adicionar]',
  standalone: true,
  providers: [
    { provide: DIRECTIVE_BUTTON, useExisting: forwardRef(() => AdicionarAFilaDirective), multi: true },
  ],
})
export class AdicionarAFilaDirective implements AcaoBotao {
  private readonly queue = inject(QueueService);

  /** Música do botão. Sem música: a ação não faz nada. */
  readonly musica = input<Musica | null>(null);

  /** Mostra "-" se a música já estiver na fila, "+" caso contrário. */
  readonly icone = computed(() =>
    this.queue.estaNaLista(this.musica()?.Link ?? '') ? '-' : '+'
  );

  /** Adiciona à fila se não estiver; remove se já estiver. */
  onClick(): boolean {
    const m = this.musica();
    if (!m?.Link) return false;

    const indice = this.queue.indiceNaFila(m.Link);
    if (indice >= 0) {
      this.queue.removerDaFila(indice);
      return true;
    }
    return this.queue.adicionarNaFila(m.Link, { titulo: m.Obra, artista: m.Artista });
  }
}

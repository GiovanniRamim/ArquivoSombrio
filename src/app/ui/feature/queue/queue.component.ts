import { Component, computed, inject } from '@angular/core';
import { Musica } from '../../../models/musica.model';
import { TabelaDados } from '../../../models/tabela-dados.model';
import { QueueService } from '../../../services/feature/musicPlayer/queue/queue.service';
import { PlayDirective } from '../../../directives/feature/musicplayer/play.directive';
import { TabelaComponent } from '../../components/tabela/tabela.component';
import { WmpButtonComponent } from '../../components/button/button.component';
import { WmpButtonDirective } from '../../../directives/feature/modalButton.directive';
import { PlaylistAdicionarDirective } from '../../../directives/feature/playlist/playlistAdicionar.directive';

@Component({
  selector: 'app-queue',
  standalone: true,
  imports: [
    TabelaComponent,
    WmpButtonComponent,
    WmpButtonDirective,
    PlaylistAdicionarDirective,
    PlayDirective,
  ],
  templateUrl: './queue.component.html',
  styleUrl: './queue.component.css'
})
export class QueueComponent {
  readonly queue = inject(QueueService);
  readonly dadosFila = computed<TabelaDados>(() => ({
    colunas: ['Artista', 'Obra', 'Link'],
    linhas: this.queue.queue().map((musica) => ({
      Artista: musica.Artista,
      Obra: musica.Obra,
      Link: musica.Link,
    })),
  }));

  musicaDaLinha(linha: Record<string, string>): Musica {
    return new Musica(linha['Artista'] ?? '', linha['Obra'] ?? '', linha['Link'] ?? '');
  }

  acessarNoYoutube(linha: Record<string, string>): void {
    const link = linha['Link'];
    if (link) window.open(link, '_blank', 'noopener');
  }

  remover(indice: number): void {
    this.queue.removerDaFila(indice);
  }

  removerDaLinha(linha: Record<string, string>): void {
    const indice = this.indiceDaLinha(linha);
    if (indice >= 0) this.remover(indice);
  }

  mover(indice: number, para: number): void {
    const total = this.queue.queue().length;
    if (para < 0 || para >= total || para === indice) return;
    this.queue.moverNaFila(indice, para);
  }

  moverDaLinha(linha: Record<string, string>, deslocamento: number): void {
    const indice = this.indiceDaLinha(linha);
    if (indice >= 0) this.mover(indice, indice + deslocamento);
  }

  indiceDaLinha(linha: Record<string, string>): number {
    return this.queue.indiceNaFila(linha['Link'] ?? '');
  }
}

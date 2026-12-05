import { Component, inject } from '@angular/core';
import { Musica } from '../../../models/musica.model';
import { QueueService } from '../../../services/feature/musicPlayer/queue/queue.service';
import { WmpButtonComponent } from '../../components/button/button.component';
import { WmpButtonDirective } from '../../../directives/feature/modalButton.directive';
import { PlaylistAdicionarDirective } from '../../../directives/feature/playlist/playlistAdicionar.directive';

@Component({
  selector: 'app-queue',
  standalone: true,
  imports: [WmpButtonComponent, WmpButtonDirective, PlaylistAdicionarDirective],
  templateUrl: './queue.component.html',
  styleUrl: './queue.component.css'
})
export class QueueComponent {
  queue = inject(QueueService);

  rotulo(musica: Musica): string {
    return musica.Obra || musica.Link;
  }

  tocar(indice: number): void {
    this.queue.playWholeQueue(this.queue.queue(), indice);
  }

  remover(indice: number): void {
    this.queue.removerDaFila(indice);
  }

  mover(indice: number, para: number): void {
    const total = this.queue.queue().length;
    if (para < 0 || para >= total || para === indice) return;
    this.queue.moverNaFila(indice, para);
  }
}

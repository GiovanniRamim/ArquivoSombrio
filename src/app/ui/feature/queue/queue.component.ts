import { Component, inject } from '@angular/core';
import { MusicaPlayer } from '../../../models/musica-player.model';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { QueueService } from '../../../services/feature/musicPlayer/queue/queue.service';
import { ButtonComponent } from '../../components/button/button.component';
import { OpenModalDirective } from '../../../directives/feature/open-modal.directive';

@Component({
  selector: 'app-queue',
  standalone: true,
  imports: [ButtonComponent, OpenModalDirective],
  templateUrl: './queue.component.html',
  styleUrl: './queue.component.css'
})
export class QueueComponent {
  player = inject(PlayerService);
  queue = inject(QueueService);

  rotulo(musica: MusicaPlayer): string {
    return musica.titulo || musica.link;
  }

  tocar(indice: number): void {
    this.queue.playQueue(this.queue.queue(), indice);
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

import { Component, inject } from '@angular/core';
import { MusicaPlayer, PlayerService } from '../../../services/player.service';

@Component({
  selector: 'app-queue',
  standalone: true,
  imports: [],
  templateUrl: './queue.component.html',
  styleUrl: './queue.component.css'
})
export class QueueComponent {
  player = inject(PlayerService);

  rotulo(musica: MusicaPlayer): string {
    return musica.titulo || musica.link;
  }

  tocar(indice: number): void {
    this.player.playQueue(this.player.queue(), indice);
  }

  remover(indice: number): void {
    this.player.removerDaFila(indice);
  }

  mover(indice: number, para: number): void {
    const total = this.player.queue().length;
    if (para < 0 || para >= total || para === indice) return;
    this.player.moverNaFila(indice, para);
  }
}

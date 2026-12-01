import { Component, inject, input } from '@angular/core';
import { MusicaPlayer } from '../../../models/musica-player.model';
import { PlayerService } from '../../../services/player.service';
import { QueueService } from '../../../services/queue.service';
import { ButtonComponent } from '../../components/button/button.component';
import { DropdownDirective, OpcaoDropdown } from '../../directives/button/dropdown.directive';

@Component({
  selector: 'app-queue',
  standalone: true,
  imports: [ButtonComponent, DropdownDirective],
  templateUrl: './queue.component.html',
  styleUrl: './queue.component.css'
})
export class QueueComponent {
  player = inject(PlayerService);
  queue = inject(QueueService);

  /** Biblioteca de onde são sorteadas as músicas de "Summon whispers" */
  fonte = input<MusicaPlayer[]>([]);

  readonly opcoesFila: OpcaoDropdown[] = [
    { rotulo: 'Summon whispers', acao: () => this.player.adicionarAleatorias(5, this.fonte()) },
    { rotulo: 'Purge Spirits', acao: () => this.queue.limparFila() },
  ];

  rotulo(musica: MusicaPlayer): string {
    return musica.titulo || musica.link;
  }

  tocar(indice: number): void {
    this.player.playQueue(this.queue.queue(), indice);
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

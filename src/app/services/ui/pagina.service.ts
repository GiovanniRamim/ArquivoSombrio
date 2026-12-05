import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { QueueService } from '../feature/musicPlayer/queue/queue.service';

@Injectable({ providedIn: 'root' })
export class PaginaService {
  private readonly paginaSubject = new BehaviorSubject<string>('musica');
  private readonly queue = inject(QueueService);

  /** Página atualmente selecionada, emitida sempre que muda. */
  readonly pagina$: Observable<string> = this.paginaSubject.asObservable();

  selecionar(pagina: string): void {
    this.paginaSubject.next(pagina);
  }

  tocar(musica: any) {
    this.queue.playMusicInQueue(musica.Link);
  }
}

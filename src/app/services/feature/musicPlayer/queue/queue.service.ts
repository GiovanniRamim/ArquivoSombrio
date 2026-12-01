import { Injectable, inject } from '@angular/core';
import { getVideoId, MusicaPlayer } from '../../../../models/musica-player.model';
import { PlayerService } from '../player.service';

export const CURRENT_QUEUE_CACHE_KEY = 'arquivo-sombrio.current-queue';

export interface CachedQueue {
  queue: MusicaPlayer[];
  index: number;
  current?: MusicaPlayer | null;
}

@Injectable({ providedIn: 'root' })
export class QueueService {
  private readonly player = inject(PlayerService);

  readonly queue = this.player.queue;
  readonly index = this.player.index;
  readonly current = this.player.current;
  readonly filaTemporariaAtiva = this.player.filaTemporariaAtiva;

  playQueue(list: MusicaPlayer[], i: number) {
    this.player.playQueue(list, i);
  }

  estaNaLista(link: string): boolean {
    const videoId = getVideoId(link);
    return !!videoId && this.queue().some((musica) => getVideoId(musica.link) === videoId);
  }

  indiceNaFila(link: string): number {
    const videoId = getVideoId(link);
    if (!videoId) return -1;
    return this.queue().findIndex((musica) => getVideoId(musica.link) === videoId);
  }

  setCurrent(musica: MusicaPlayer | null): void {
    this.player.setCurrent(musica);
  }

  loadCurrent(): void {
    this.player.loadCurrent();
  }

  adicionarNaFila(link: string, info: { titulo?: string; artista?: string } = {}): boolean {
    const videoId = getVideoId(link);
    if (!videoId) {
      console.warn('Link do YouTube inválido:', link);
      return false;
    }
    if (this.queue().some((musica) => getVideoId(musica.link) === videoId)) return true;

    this.queue.update((fila) => [
      ...fila,
      { id: videoId, titulo: info.titulo ?? '', artista: info.artista ?? '', link },
    ]);

    if (!this.current()) {
      this.index.set(0);
      this.setCurrent(this.queue()[0]);
      this.loadCurrent();
    } else {
      this.cacheQueue();
    }
    return true;
  }

  removerDaFila(indice: number): void {
    const fila = this.queue();
    if (indice < 0 || indice >= fila.length) return;

    const nova = fila.filter((_, i) => i !== indice);
    this.queue.set(nova);

    const indiceAtual = this.index();
    if (indiceAtual === indice) {
      this.index.set(-1);
    } else if (indiceAtual > indice) {
      this.index.set(indiceAtual - 1);
    }
    this.cacheQueue();
  }

  limparFila(): void {
    this.queue.set([]);
    this.index.set(-1);
    this.cacheQueue();
  }

  moverNaFila(de: number, para: number): void {
    const fila = [...this.queue()];
    if (de === para || de < 0 || para < 0 || de >= fila.length || para >= fila.length) return;

    const atual = this.queue()[this.index()] ?? null;
    const [item] = fila.splice(de, 1);
    fila.splice(para, 0, item);
    this.queue.set(fila);
    this.index.set(atual ? fila.indexOf(atual) : -1);
    this.cacheQueue();
  }

  adicionarAleatorias(quantidade: number): void {
    const embaralhadas = [...this.player.musicasTotais()];
    for (let i = embaralhadas.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [embaralhadas[i], embaralhadas[j]] = [embaralhadas[j], embaralhadas[i]];
    }
    embaralhadas.slice(0, quantidade).forEach((musica) =>
      this.adicionarNaFila(musica.Link, { titulo: musica.Obra, artista: musica.Artista })
    );
  }

  cacheQueue(): void {
    try {
      const current = this.filaTemporariaAtiva()
        ? this.queue()[this.index()] ?? null
        : this.current();
      const cached: CachedQueue = {
        queue: this.queue(),
        index: this.index(),
        current,
      };
      window.localStorage.setItem(CURRENT_QUEUE_CACHE_KEY, JSON.stringify(cached));
    } catch (error) {
      console.error('Não foi possível salvar a fila atual no cache.', error);
    }
  }
}

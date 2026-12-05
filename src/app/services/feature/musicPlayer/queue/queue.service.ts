import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { getVideoId, MusicaPlayer } from '../../../../models/musica-player.model';
import { Musica } from '../../../../models/musica.model';
import { PlayerService } from '../player.service';
import { isMusica } from '../../../../utils/is-musica';

export const CURRENT_QUEUE_CACHE_KEY = 'arquivo-sombrio.current-queue';

export interface CachedQueue {
  queue: MusicaPlayer[];
  index: number;
  current?: MusicaPlayer | null;
}

@Injectable({ providedIn: 'root' })
export class QueueService {
  private readonly player = inject(PlayerService);

  private readonly filaTemporaria = signal<Musica[] | null>(null);
  private readonly indiceFilaTemporaria = signal(-1);

  readonly queue = signal<Musica[]>([]);
  readonly index = signal(-1);
  readonly current = toSignal(this.player.current$, { initialValue: null });
  readonly filaTemporariaAtiva = computed(() => this.filaTemporaria() !== null);

  constructor() {
    this.player.faixaEncerrada$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.next());
  }

  playWholeQueue(queue: Musica[], index: number): void {
    this.filaTemporaria.set(null);
    this.indiceFilaTemporaria.set(-1);
    this.queue.set(queue);
    this.index.set(index);
    this.setCurrent(queue[index] ?? null);
    this.loadCurrent();
  }

  playMusicInQueue(link: string, info: { titulo?: string; artista?: string } = {}): boolean {
    const videoId = getVideoId(link);
    if (!videoId) {
      console.warn('Link do YouTube inválido:', link);
      return false;
    }

    if (videoId === getVideoId(this.current()?.link)) {
      this.player.toggle();
      return true;
    }

    const filaTemporaria = this.filaTemporaria();
    const indiceTemporario = filaTemporaria?.findIndex((musica) =>
      getVideoId(musica.Link) === videoId
    ) ?? -1;
    if (filaTemporaria && indiceTemporario >= 0) {
      this.indiceFilaTemporaria.set(indiceTemporario);
      this.setCurrent(filaTemporaria[indiceTemporario]);
      this.loadCurrent();
      return true;
    }

    // já está na fila: toca a partir dela, sem recriar a lista
    const existente = this.queue().findIndex((musica) => getVideoId(musica.Link) === videoId);
    if (existente >= 0) {
      this.filaTemporaria.set(null);
      this.indiceFilaTemporaria.set(-1);
      this.index.set(existente);
      this.setCurrent(this.queue()[existente]);
      this.loadCurrent();
      return true;
    }

    // reproduz links avulsos sem adicioná-los à fila
    this.filaTemporaria.set(null);
    this.indiceFilaTemporaria.set(-1);
    this.index.set(-1);
    this.setCurrent(new Musica(info.artista ?? '', info.titulo ?? '', link));
    this.loadCurrent();
    this.cacheQueue();
    return true;
  }

  playTemporaryQueue(queue: Musica[], index = 0): boolean {
    if (!queue.length || !Number.isInteger(index) || index < 0 || index >= queue.length) {
      return false;
    }

    this.filaTemporaria.set(queue);
    this.indiceFilaTemporaria.set(index);
    this.setCurrent(queue[index]);
    this.loadCurrent();
    return true;
  }

  next() {
    const filaTemporaria = this.filaTemporaria();
    if (filaTemporaria) {
      const n = filaTemporaria.length;
      const indiceAtual = this.indiceFilaTemporaria();
      if (n === 0 || (n <= 1 && indiceAtual >= 0)) return;

      const indice = indiceAtual < 0 ? 0 : (indiceAtual + 1) % n;
      this.indiceFilaTemporaria.set(indice);
      this.setCurrent(filaTemporaria[indice]);
      this.loadCurrent();
      return;
    }

    const n = this.queue().length;
    if (n === 0 || (n <= 1 && this.index() >= 0)) return;
    const index = this.index() < 0 ? 0 : (this.index() + 1) % n;
    this.index.set(index);
    this.setCurrent(this.queue()[index]);
    this.loadCurrent();
  }

  prev() {
    const filaTemporaria = this.filaTemporaria();
    const filaAtiva = filaTemporaria ?? this.queue();
    const indiceAtual = filaTemporaria ? this.indiceFilaTemporaria() : this.index();
    const n = filaAtiva.length;
    if (this.player.currentTime() > 3 || n <= 1 || indiceAtual < 0) return this.player.seek(0);

    const index = (indiceAtual - 1 + n) % n;
    if (filaTemporaria) this.indiceFilaTemporaria.set(index);
    else this.index.set(index);
    this.setCurrent(filaAtiva[index]);
    this.loadCurrent();
  }

  estaNaLista(link: string): boolean {
    const videoId = getVideoId(link);
    return !!videoId && this.queue().some((musica) => getVideoId(musica.Link) === videoId);
  }

  indiceNaFila(link: string): number {
    const videoId = getVideoId(link);
    if (!videoId) return -1;
    return this.queue().findIndex((musica) => getVideoId(musica.Link) === videoId);
  }

  setCurrent(musica: Musica | null): void {
    const faixaAtual = musica ? this.converterParaMusicaPlayer(musica) : null;
    if (musica && !faixaAtual) console.warn('Link do YouTube inválido:', musica.Link);
    this.player.setCurrent(faixaAtual);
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
    if (this.queue().some((musica) => getVideoId(musica.Link) === videoId)) return true;

    this.queue.update((fila) => [
      ...fila,
      new Musica(info.artista ?? '', info.titulo ?? '', link),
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

  preencherMetadados(catalogo: Record<string, string>[]): void {
    const metadadosPorVideo = new Map<string, { titulo: string; artista: string }>();
    for (const musica of catalogo) {
      const id = getVideoId(musica['Link'] ?? '');
      const titulo = (musica['Obra'] ?? musica['Nome'] ?? '').trim();
      const artista = (musica['Artista'] ?? '').trim();
      if (id && (titulo || artista) && !metadadosPorVideo.has(id)) {
        metadadosPorVideo.set(id, { titulo, artista });
      }
    }

    let alterou = false;
    const completarMetadados = (musica: Musica): Musica => {
      const id = getVideoId(musica.Link);
      const metadados = id ? metadadosPorVideo.get(id) : undefined;
      if (!metadados) return musica;

      const titulo = musica.Obra.trim() ? musica.Obra : metadados.titulo;
      const artista = musica.Artista.trim() ? musica.Artista : metadados.artista;
      if (titulo === musica.Obra && artista === musica.Artista) return musica;

      alterou = true;
      return new Musica(artista, titulo, musica.Link);
    };
    const filaOriginal = this.queue();
    const fila = filaOriginal.map(completarMetadados);
    const atual = this.current();
    const videoIdAtual = atual ? getVideoId(atual.link) : undefined;
    const indiceAtualNaFila = videoIdAtual
      ? filaOriginal.findIndex((musica) => getVideoId(musica.Link) === videoIdAtual)
      : -1;
    let atualAtualizada: Musica | null = null;
    if (atual && indiceAtualNaFila >= 0) atualAtualizada = fila[indiceAtualNaFila];
    else if (atual) {
      atualAtualizada = completarMetadados(
        new Musica(atual.artista ?? '', atual.titulo, atual.link),
      );
    }

    if (alterou) {
      this.queue.set(fila);
      this.setCurrent(atualAtualizada);
    }
  }

  private converterParaMusicaPlayer(musica: Musica): MusicaPlayer | null {
    const id = getVideoId(musica.Link);
    if (!id) return null;

    return {
      id,
      titulo: musica.Obra,
      artista: musica.Artista,
      link: musica.Link,
    };
  }

  cacheQueue(): void {
    try {
      const currentMusic = this.filaTemporariaAtiva()
        ? this.queue()[this.index()] ?? null
        : null;
      const current = currentMusic
        ? this.converterParaMusicaPlayer(currentMusic)
        : this.current();
      const queue = this.queue()
        .map((musica) => this.converterParaMusicaPlayer(musica))
        .filter((musica): musica is MusicaPlayer => musica !== null);
      const cached: CachedQueue = {
        queue,
        index: this.index(),
        current,
      };
      window.localStorage.setItem(CURRENT_QUEUE_CACHE_KEY, JSON.stringify(cached));
    } catch (error) {
      console.error('Não foi possível salvar a fila atual no cache.', error);
    }
  }

  restoreQueue(): void {
    this.filaTemporaria.set(null);
    this.indiceFilaTemporaria.set(-1);

    let cached: string | null;
    try {
      cached = window.localStorage.getItem(CURRENT_QUEUE_CACHE_KEY);
    } catch (error) {
      console.error('Não foi possível acessar o cache da fila atual.', error);
      return;
    }
    if (!cached) return;

    let queueCache: unknown;
    try {
      queueCache = JSON.parse(cached);
    } catch (error) {
      console.error('Não foi possível ler a fila salva no cache.', error);
      return;
    }

    if (!this.isCachedQueue(queueCache)) {
      console.warn('A fila salva no cache possui um formato inválido.');
      return;
    }

    const queue: Musica[] = [];
    for (const musica of queueCache.queue) {
      const videoId = getVideoId(musica.link);
      if (videoId) queue.push(new Musica(musica.artista ?? '', musica.titulo, musica.link));
    }

    const index = queueCache.index >= 0 && queueCache.index < queue.length
      ? queueCache.index
      : 0;
    const cachedCurrent = queueCache.current;
    const cachedVideoId = cachedCurrent ? getVideoId(cachedCurrent.link) : undefined;
    const restoredCurrent = cachedCurrent && cachedVideoId
      ? queue.find((musica) => getVideoId(musica.Link) === cachedVideoId) ??
        new Musica(cachedCurrent.artista ?? '', cachedCurrent.titulo, cachedCurrent.link)
      : queue[index] ?? null;

    if (!restoredCurrent) {
      console.warn('A fila salva no cache não contém links válidos do YouTube.');
      return;
    }

    const restoredVideoId = getVideoId(restoredCurrent.Link);
    const currentIndex = restoredVideoId
      ? queue.findIndex((musica) => getVideoId(musica.Link) === restoredVideoId)
      : -1;
    this.queue.set(queue);
    this.index.set(currentIndex);
    this.setCurrent(restoredCurrent);
    this.loadCurrent();
  }

  private isCachedQueue(value: unknown): value is CachedQueue {
    if (typeof value !== 'object' || value === null) return false;
    const cached = value as Record<string, unknown>;

    return Array.isArray(cached['queue']) &&
      cached['queue'].every(isMusica) &&
      typeof cached['index'] === 'number' &&
      (cached['current'] === undefined || cached['current'] === null || isMusica(cached['current']));
  }
}

import { Injectable, NgZone, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject } from 'rxjs';

declare global {
  interface Window { YT: any; onYouTubeIframeAPIReady: () => void; }
}

export interface MusicaPlayer { id: number | string; titulo: string; artista?: string; link: string; }

export const getVideoId = (url = ''): string | undefined =>
  url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1];

const CURRENT_QUEUE_CACHE_KEY = 'arquivo-sombrio.current-queue';

interface CachedQueue {
  queue: MusicaPlayer[];
  index: number;
  current?: MusicaPlayer | null;
}

function isMusica(value: unknown): value is MusicaPlayer {
  if (typeof value !== 'object' || value === null) return false;
  const musica = value as Record<string, unknown>;

  return (
    (typeof musica['id'] === 'number' || typeof musica['id'] === 'string') &&
    typeof musica['titulo'] === 'string' &&
    (musica['artista'] === undefined || typeof musica['artista'] === 'string') &&
    typeof musica['link'] === 'string'
  );
}

function isCachedQueue(value: unknown): value is CachedQueue {
  if (typeof value !== 'object' || value === null) return false;
  const cached = value as Record<string, unknown>;

  return Array.isArray(cached['queue']) &&
    cached['queue'].every(isMusica) &&
    typeof cached['index'] === 'number' &&
    (cached['current'] === undefined || cached['current'] === null || isMusica(cached['current']));
}

@Injectable({ providedIn: 'root' })
export class PlayerService {
  private yt: any;
  private ready = false;
  private pollId?: ReturnType<typeof setInterval>;
  private videoWidth = 640;
  private videoHeight = 360;

  readonly queue = signal<MusicaPlayer[]>([]);
  readonly index = signal(-1);
  readonly playing = signal(false);
  readonly currentTime = signal(0);
  readonly duration = signal(0);
  readonly volume = signal(60);
  private readonly currentSubject = new BehaviorSubject<MusicaPlayer | null>(null);
  readonly current$ = this.currentSubject.asObservable();
  readonly current = toSignal(this.current$, { initialValue: null });

  constructor(private zone: NgZone) {}

  private setCurrent(musica: MusicaPlayer | null): void {
    this.currentSubject.next(musica);
  }

  /** Chamado uma vez pelo ModalLayer, com o id do elemento que hospeda o iframe */
  async init(elementId: string): Promise<void> {
    await this.loadApi();
    this.yt = new window.YT.Player(elementId, {
      width: this.videoWidth,
      height: this.videoHeight,
      playerVars: { playsinline: 1, rel: 0 },
      events: {
        onReady: () => this.zone.run(() => {
          this.ready = true;
          this.yt.setVolume(this.volume());
          this.yt.setSize(this.videoWidth, this.videoHeight);
          this.loadCurrent(); // caso já exista música selecionada
        }),
        onStateChange: (e: any) => this.zone.run(() => this.onState(e.data)),
        onError: () => this.zone.run(() => this.next()), // removido ou sem embed: pula
      },
    });
  }

  private loadApi(): Promise<void> {
    return new Promise((resolve) => {
      if (window.YT?.Player) return resolve();
      window.onYouTubeIframeAPIReady = () => resolve();
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    });
  }

  private onState(state: number) {
    const S = window.YT.PlayerState;
    this.playing.set(state === S.PLAYING);

    if (state === S.PLAYING) this.startPolling();
    else this.stopPolling();

    if (state === S.ENDED) this.next();
  }

  // o YouTube não emite evento de tempo, então faz polling
  private startPolling() {
    this.stopPolling();
    this.pollId = setInterval(() => {
      this.currentTime.set(this.yt.getCurrentTime());
      this.duration.set(this.yt.getDuration());
    }, 500);
  }

  private stopPolling() {
    if (this.pollId) clearInterval(this.pollId);
    this.pollId = undefined;
  }

  private loadCurrent() {
    const musica = this.current();
    const id = getVideoId(musica?.link);
    if (!musica || !id) {
      this.cacheQueue();
      return;
    }

    this.cacheQueue();
    if (this.ready && id) {
      this.currentTime.set(0);
      this.yt.loadVideoById(id);
    }
  }

  private cacheQueue(): void {
    try {
      const cached: CachedQueue = {
        queue: this.queue(),
        index: this.index(),
        current: this.current(),
      };
      window.localStorage.setItem(CURRENT_QUEUE_CACHE_KEY, JSON.stringify(cached));
    } catch (error) {
      console.error('Não foi possível salvar a fila atual no cache.', error);
    }
  }

  // ---- API pública ----

  restoreCurrent(): void {
    let cached: string | null;
    try {
      cached = window.localStorage.getItem(CURRENT_QUEUE_CACHE_KEY);
    } catch (error) {
      console.error('Não foi possível acessar o cache da fila atual.', error);
      return;
    }
    if (!cached) return;

    let _queue: unknown;
    try {
      _queue = JSON.parse(cached);
    } catch (error) {
      console.error('Não foi possível ler a fila salva no cache.', error);
      return;
    }

    if (!isCachedQueue(_queue)) {
      console.warn('A fila salva no cache possui um formato inválido.');
      return;
    }

    const queue: MusicaPlayer[] = [];
    for (const musica of _queue.queue) {
      const videoId = getVideoId(musica.link);
      if (videoId) queue.push({ ...musica, id: videoId });
    }

    const index = _queue.index >= 0 && _queue.index < queue.length ? _queue.index : 0;
    const cachedCurrent = _queue.current;
    const cachedVideoId = cachedCurrent ? getVideoId(cachedCurrent.link) : undefined;
    const restoredCurrent = cachedCurrent && cachedVideoId
      ? queue.find((musica) => getVideoId(musica.link) === cachedVideoId) ??
        { ...cachedCurrent, id: cachedVideoId }
      : queue[index] ?? null;

    if (!restoredCurrent) {
      console.warn('A fila salva no cache não contém links válidos do YouTube.');
      return;
    }

    const currentIndex = queue.indexOf(restoredCurrent);
    this.queue.set(queue);
    this.index.set(currentIndex);
    this.setCurrent(restoredCurrent);
    this.loadCurrent();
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
    const completarMetadados = (musica: MusicaPlayer): MusicaPlayer => {
      const id = getVideoId(musica.link);
      const metadados = id ? metadadosPorVideo.get(id) : undefined;
      if (!metadados) return musica;

      const titulo = musica.titulo.trim() ? musica.titulo : metadados.titulo;
      const artista = musica.artista?.trim() ? musica.artista : metadados.artista;
      if (titulo === musica.titulo && artista === musica.artista) return musica;

      alterou = true;
      return { ...musica, titulo, artista };
    };
    const filaOriginal = this.queue();
    const fila = filaOriginal.map(completarMetadados);
    const atual = this.current();
    const indiceAtualNaFila = atual ? filaOriginal.indexOf(atual) : -1;
    let atualAtualizada = atual;
    if (atual && indiceAtualNaFila >= 0) atualAtualizada = fila[indiceAtualNaFila];
    else if (atual) atualAtualizada = completarMetadados(atual);

    if (alterou) {
      this.queue.set(fila);
      this.setCurrent(atualAtualizada);
      this.cacheQueue();
    }
  }

  playQueue(list: MusicaPlayer[], i: number) {
    this.queue.set(list);
    this.index.set(i);
    this.setCurrent(list[i] ?? null);
    this.loadCurrent();
  }

  toggle() {
    this.playing() ? this.yt.pauseVideo() : this.yt.playVideo();
  }

  next() {
    const n = this.queue().length;
    if (n === 0 || (n <= 1 && this.index() >= 0)) return;
    const index = this.index() < 0 ? 0 : (this.index() + 1) % n;
    this.index.set(index);
    this.setCurrent(this.queue()[index]);
    this.loadCurrent();
  }

  prev() {
    const n = this.queue().length;
    if (this.currentTime() > 3 || n <= 1 || this.index() < 0) return this.seek(0);
    const index = (this.index() - 1 + n) % n;
    this.index.set(index);
    this.setCurrent(this.queue()[index]);
    this.loadCurrent();
  }

  seek(seconds: number) {
    this.yt.seekTo(seconds, true);
    this.currentTime.set(seconds);
  }

  setVolume(v: number) {
    this.yt.setVolume(v);
    this.volume.set(v);
  }

  setVideoSize(width: number, height: number): void {
    this.videoWidth = width;
    this.videoHeight = height;
    if (this.ready) this.yt.setSize(width, height);
  }

    // 1. ID do vídeo atual, derivado do link (substitui o uso do id da lista)
  readonly currentVideoId = computed(() => getVideoId(this.current()?.link));

  // 2. Toca um link diretamente
  playLink(link: string, info: { titulo?: string; artista?: string } = {}): boolean {
    const videoId = getVideoId(link);
    if (!videoId) {
      console.warn('Link do YouTube inválido:', link);
      return false;
    }

    // clicou na música que já está carregada: alterna play/pause
    if (videoId === this.currentVideoId()) {
      this.cacheQueue();
      this.toggle();
      return true;
    }

    // já está na fila: toca a partir dela, sem recriar a lista
    const existente = this.queue().findIndex((m) => getVideoId(m.link) === videoId);
    if (existente >= 0) {
      this.index.set(existente);
      this.setCurrent(this.queue()[existente]);
      this.loadCurrent();
      return true;
    }

    // reproduz links avulsos sem adicioná-los à fila
    this.index.set(-1);
    this.setCurrent({ id: videoId, titulo: info.titulo ?? '', artista: info.artista ?? '', link });
    this.loadCurrent();
    return true;
  }

  // Adiciona uma música ao fim da fila; começa a tocar se nada estiver carregado
  adicionarNaFila(link: string, info: { titulo?: string; artista?: string } = {}): boolean {
    const videoId = getVideoId(link);
    if (!videoId) {
      console.warn('Link do YouTube inválido:', link);
      return false;
    }

    // evita duplicar a mesma música na fila
    if (this.queue().some((m) => getVideoId(m.link) === videoId)) return true;

    this.queue.update((q) => [
      ...q,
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

  // Remove um item da fila, sem interromper a música que está tocando
  removerDaFila(indice: number) {
    const fila = this.queue();
    if (indice < 0 || indice >= fila.length) return;

    const atual = this.current();
    const nova = fila.filter((_, i) => i !== indice);
    this.queue.set(nova);

    // a música atual continua tocando; apenas o índice é recalculado
    if (atual) {
      const idAtual = getVideoId(atual.link);
      const novoIndice = nova.findIndex((m) => getVideoId(m.link) === idAtual);
      this.index.set(novoIndice);
    } else {
      this.index.set(-1);
    }

    this.cacheQueue();
  }

  /** Adiciona até `quantidade` músicas sorteadas de `fonte` à fila (sem repetir as já existentes) */
  adicionarAleatorias(quantidade: number, fonte: MusicaPlayer[]): void {
    const embaralhadas = [...fonte];
    for (let i = embaralhadas.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [embaralhadas[i], embaralhadas[j]] = [embaralhadas[j], embaralhadas[i]];
    }
    embaralhadas.slice(0, quantidade).forEach((m) =>
      this.adicionarNaFila(m.link, { titulo: m.titulo, artista: m.artista })
    );
  }

  /** Esvazia a fila; a música em reprodução continua tocando */
  limparFila(): void {
    this.queue.set([]);
    this.index.set(-1);
    this.cacheQueue();
  }

  // Move um item da fila de uma posição para outra (reordenação)
  moverNaFila(de: number, para: number) {
    const fila = [...this.queue()];
    if (de === para || de < 0 || para < 0 || de >= fila.length || para >= fila.length) return;

    const atual = this.current();
    const indiceAtual = atual ? fila.indexOf(atual) : -1;
    const [item] = fila.splice(de, 1);
    fila.splice(para, 0, item);
    this.queue.set(fila);
    this.index.set(indiceAtual >= 0 && atual ? fila.indexOf(atual) : -1);
    this.cacheQueue();
  }

  // 3. Verifica se um link é o que está tocando (para o destaque)
  isCurrent(link: string): boolean {
    return getVideoId(link) === this.currentVideoId();
  }

  // IDs dos vídeos da fila; recalculado só quando a fila muda
  readonly idsNaFila = computed(
    () => new Set(this.queue().map((m) => getVideoId(m.link)).filter((id): id is string => !!id))
  );

  // Verifica se um link está na fila de reprodução (pelo ID do vídeo)
  estaNaLista(link: string): boolean {
    const videoId = getVideoId(link);
    return !!videoId && this.idsNaFila().has(videoId);
  }

  // Retorna a posição de um link na fila, ou -1 se não estiver nela
  indiceNaFila(link: string): number {
    const videoId = getVideoId(link);
    if (!videoId) return -1;
    return this.queue().findIndex((m) => getVideoId(m.link) === videoId);
  }
}
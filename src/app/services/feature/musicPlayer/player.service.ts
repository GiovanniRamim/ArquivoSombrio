import { Injectable, NgZone, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Subject } from 'rxjs';
import { MusicaPlayer, getVideoId } from '../../../models/musica-player.model';
import { DataService } from '../../data/data.service';
import { Musica } from '../../../models/musica.model';

export type { MusicaPlayer } from '../../../models/musica-player.model';
export { getVideoId } from '../../../models/musica-player.model';

declare global {
  interface Window { YT: any; onYouTubeIframeAPIReady: () => void; }
}

@Injectable({ providedIn: 'root' })
export class PlayerService {
  private yt: any;
  private ready = false;
  private pollId?: ReturnType<typeof setInterval>;
  private videoWidth = 640;
  private videoHeight = 360;

  readonly playing = signal(false);
  readonly currentTime = signal(0);
  readonly duration = signal(0);
  readonly volume = signal(60);
  private readonly currentSubject = new BehaviorSubject<MusicaPlayer | null>(null);
  readonly current$ = this.currentSubject.asObservable();
  readonly current = toSignal(this.current$, { initialValue: null });
  private readonly faixaEncerradaSubject = new Subject<void>();
  readonly faixaEncerrada$ = this.faixaEncerradaSubject.asObservable();
  readonly musicasTotais = signal<Musica[]>([]);

  constructor(
    private zone: NgZone,
    private data: DataService,
  ) {
    void this.carregarMusicas()
      .then((musicas) => this.musicasTotais.set(musicas))
      .catch((error: unknown) => {
        console.error('Não foi possível carregar as músicas.', error);
      });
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
        onError: () => this.zone.run(() => this.faixaEncerradaSubject.next()),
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

    if (state === S.ENDED) this.faixaEncerradaSubject.next();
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

  setCurrent(musica: MusicaPlayer | null): void {
    this.duration.set(0);
    this.currentSubject.next(musica);
  }

  loadCurrent() {
    const musica = this.current();
    const id = getVideoId(musica?.link);
    if (!musica || !id) {
      return;
    }

    if (this.ready && id) {
      this.currentTime.set(0);
      this.yt.loadVideoById(id);
    }
  }

  toggle() {
    this.playing() ? this.yt.pauseVideo() : this.yt.playVideo();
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

  // 3. Verifica se um link é o que está tocando (para o destaque)
  isCurrent(link: string): boolean {
    return getVideoId(link) === this.currentVideoId();
  }

  async carregarMusicas(caminho = 'assets/musica.csv'): Promise<Musica[]> {
    const { linhas } = await this.data.extrair(caminho);

    return linhas.map((linha) =>
      new Musica(
        (linha['Artista'] ?? '').trim(),
        (linha['Obra'] ?? linha['Nome'] ?? '').trim(),
        (linha['Link'] ?? '').trim(),
      )
    );
  }
}
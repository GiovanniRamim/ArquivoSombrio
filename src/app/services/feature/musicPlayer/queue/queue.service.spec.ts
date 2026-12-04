import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { MusicaPlayer } from '../../../../models/musica-player.model';
import { Musica } from '../../../../models/musica.model';
import { PlayerService } from '../player.service';
import { CURRENT_QUEUE_CACHE_KEY, QueueService } from './queue.service';

function createPlayerMock() {
  const current$ = new BehaviorSubject<MusicaPlayer | null>(null);

  return {
    current$: current$.asObservable(),
    faixaEncerrada$: new Subject<void>(),
    currentTime: signal(0),
    musicasTotais: signal<Musica[]>([]),
    setCurrent: jasmine.createSpy('setCurrent')
      .and.callFake((musica: MusicaPlayer | null) => current$.next(musica)),
    loadCurrent: jasmine.createSpy('loadCurrent'),
    toggle: jasmine.createSpy('toggle'),
    seek: jasmine.createSpy('seek'),
  };
}

describe('QueueService', () => {
  let queue: QueueService;
  let player: ReturnType<typeof createPlayerMock>;

  const link = (id: string) => `https://www.youtube.com/watch?v=${id}`;
  const musica = (id: string, titulo = id) => new Musica('Artista', titulo, link(id));

  beforeEach(() => {
    window.localStorage.removeItem(CURRENT_QUEUE_CACHE_KEY);
    player = createPlayerMock();
    TestBed.configureTestingModule({
      providers: [
        QueueService,
        { provide: PlayerService, useValue: player },
      ],
    });
    queue = TestBed.inject(QueueService);
  });

  afterEach(() => {
    window.localStorage.removeItem(CURRENT_QUEUE_CACHE_KEY);
  });

  it('starts the requested track and loads the whole queue', () => {
    const tracks = [musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')];

    queue.playWholeQueue(tracks, 1);

    expect(queue.queue()).toEqual(tracks);
    expect(queue.index()).toBe(1);
    expect(queue.current()).toEqual({
      id: '9bZkp7q19f0',
      titulo: '9bZkp7q19f0',
      artista: 'Artista',
      link: tracks[1].Link,
    });
    expect(player.loadCurrent).toHaveBeenCalledTimes(1);
    expect(queue.filaTemporariaAtiva()).toBeFalse();
  });

  it('rejects invalid standalone links and toggles when the requested track is already current', () => {
    const warn = spyOn(console, 'warn');

    expect(queue.playMusicInQueue('invalid')).toBeFalse();
    expect(warn).toHaveBeenCalled();

    queue.playMusicInQueue(link('dQw4w9WgXcQ'));
    player.loadCurrent.calls.reset();

    expect(queue.playMusicInQueue(link('dQw4w9WgXcQ'))).toBeTrue();
    expect(player.toggle).toHaveBeenCalledTimes(1);
    expect(player.loadCurrent).not.toHaveBeenCalled();
  });

  it('plays tracks already in the main queue without replacing the queue', () => {
    const tracks = [musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')];
    queue.playWholeQueue(tracks, 0);

    expect(queue.playMusicInQueue(link('9bZkp7q19f0'))).toBeTrue();

    expect(queue.queue()).toEqual(tracks);
    expect(queue.index()).toBe(1);
    expect(queue.current()?.link).toBe(link('9bZkp7q19f0'));
    expect(queue.filaTemporariaAtiva()).toBeFalse();
    expect(player.loadCurrent).toHaveBeenCalledTimes(2);
  });

  it('plays an individual track without adding it to the queue', () => {
    const trackLink = link('dQw4w9WgXcQ');

    expect(queue.playMusicInQueue(trackLink, { titulo: 'Título', artista: 'Artista' })).toBeTrue();

    expect(queue.queue()).toEqual([]);
    expect(queue.index()).toBe(-1);
    expect(queue.current()).toEqual({
      id: 'dQw4w9WgXcQ',
      titulo: 'Título',
      artista: 'Artista',
      link: trackLink,
    });
    expect(JSON.parse(window.localStorage.getItem(CURRENT_QUEUE_CACHE_KEY)!)).toEqual({
      queue: [],
      index: -1,
      current: queue.current(),
    });
  });

  it('validates temporary queues and leaves the main queue intact', () => {
    const main = [musica('aqz-KE-bpKQ')];
    const temporary = [musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')];
    queue.playWholeQueue(main, 0);

    expect(queue.playTemporaryQueue([], 0)).toBeFalse();
    expect(queue.playTemporaryQueue(temporary, -1)).toBeFalse();
    expect(queue.playTemporaryQueue(temporary, 2)).toBeFalse();
    expect(queue.playTemporaryQueue(temporary, 1)).toBeTrue();

    expect(queue.queue()).toEqual(main);
    expect(queue.index()).toBe(0);
    expect(queue.current()?.link).toBe(temporary[1].Link);
    expect(queue.filaTemporariaAtiva()).toBeTrue();
  });

  it('advances and wraps around a temporary queue, including ended-track events', () => {
    const temporary = [musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')];
    queue.playTemporaryQueue(temporary);

    queue.next();
    expect(queue.current()?.link).toBe(temporary[1].Link);

    player.faixaEncerrada$.next();
    expect(queue.current()?.link).toBe(temporary[0].Link);
  });

  it('advances the main queue, starts from an unselected position, and stops on a lone track', () => {
    queue.playWholeQueue([musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')], -1);

    queue.next();
    expect(queue.index()).toBe(0);
    queue.next();
    expect(queue.index()).toBe(1);
    queue.next();
    expect(queue.index()).toBe(0);

    queue.playWholeQueue([musica('aqz-KE-bpKQ')], 0);
    player.loadCurrent.calls.reset();
    queue.next();
    expect(queue.index()).toBe(0);
    expect(player.loadCurrent).not.toHaveBeenCalled();
  });

  it('seeks to the beginning when the track has played long enough', () => {
    queue.playWholeQueue([musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')], 1);
    player.currentTime.set(4);

    queue.prev();

    expect(player.seek).toHaveBeenCalledOnceWith(0);
    expect(queue.index()).toBe(1);
  });

  it('moves to the previous track and wraps around when near the beginning', () => {
    const tracks = [musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')];
    queue.playWholeQueue(tracks, 0);

    queue.prev();

    expect(queue.index()).toBe(1);
    expect(queue.current()?.link).toBe(tracks[1].Link);
    expect(player.loadCurrent).toHaveBeenCalledTimes(2);
  });

  it('reports whether links are in the queue and their positions', () => {
    queue.playWholeQueue([musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')], 0);

    expect(queue.estaNaLista(link('9bZkp7q19f0'))).toBeTrue();
    expect(queue.estaNaLista('invalid')).toBeFalse();
    expect(queue.indiceNaFila(link('9bZkp7q19f0'))).toBe(1);
    expect(queue.indiceNaFila('invalid')).toBe(-1);
  });

  it('sets the current track to null and warns for an invalid track', () => {
    const warn = spyOn(console, 'warn');

    queue.setCurrent(musica('invalid'));

    expect(player.setCurrent).toHaveBeenCalledOnceWith(null);
    expect(warn).toHaveBeenCalled();
  });

  it('adds a valid track, starts playback when there is no current track, and ignores duplicates', () => {
    const trackLink = link('dQw4w9WgXcQ');

    expect(queue.adicionarNaFila('invalid')).toBeFalse();
    expect(queue.adicionarNaFila(trackLink, { titulo: 'Título', artista: 'Artista' })).toBeTrue();
    expect(queue.queue()).toEqual([new Musica('Artista', 'Título', trackLink)]);
    expect(queue.index()).toBe(0);
    expect(queue.current()?.link).toBe(trackLink);

    expect(queue.adicionarNaFila('https://youtu.be/dQw4w9WgXcQ')).toBeTrue();
    expect(queue.queue()).toHaveSize(1);
  });

  it('caches queue additions when another track is already current', () => {
    queue.playMusicInQueue(link('dQw4w9WgXcQ'));

    queue.adicionarNaFila(link('9bZkp7q19f0'));

    const cached = JSON.parse(window.localStorage.getItem(CURRENT_QUEUE_CACHE_KEY)!);
    expect(cached.queue).toHaveSize(1);
    expect(cached.current.link).toBe(link('dQw4w9WgXcQ'));
  });

  it('removes tracks and adjusts or clears the current index appropriately', () => {
    queue.playWholeQueue([
      musica('dQw4w9WgXcQ'),
      musica('9bZkp7q19f0'),
      musica('aqz-KE-bpKQ'),
    ], 2);

    queue.removerDaFila(0);
    expect(queue.index()).toBe(1);

    queue.removerDaFila(1);
    expect(queue.index()).toBe(-1);
    expect(queue.queue()).toEqual([musica('9bZkp7q19f0')]);
    expect(window.localStorage.getItem(CURRENT_QUEUE_CACHE_KEY)).not.toBeNull();
  });

  it('clears the queue and resets its index', () => {
    queue.playWholeQueue([musica('dQw4w9WgXcQ')], 0);

    queue.limparFila();

    expect(queue.queue()).toEqual([]);
    expect(queue.index()).toBe(-1);
    expect(window.localStorage.getItem(CURRENT_QUEUE_CACHE_KEY)).not.toBeNull();
  });

  it('moves queue items while keeping the current track selected', () => {
    const tracks = [
      musica('dQw4w9WgXcQ'),
      musica('9bZkp7q19f0'),
      musica('aqz-KE-bpKQ'),
    ];
    queue.playWholeQueue(tracks, 1);

    queue.moverNaFila(1, 0);

    expect(queue.queue()).toEqual([tracks[1], tracks[0], tracks[2]]);
    expect(queue.index()).toBe(0);
    expect(queue.current()?.link).toBe(tracks[1].Link);
  });

  it('does not alter the queue for invalid move or removal indices', () => {
    const tracks = [musica('dQw4w9WgXcQ'), musica('9bZkp7q19f0')];
    queue.playWholeQueue(tracks, 0);

    queue.moverNaFila(-1, 1);
    queue.moverNaFila(0, 2);
    queue.moverNaFila(0, 0);
    queue.removerDaFila(-1);
    queue.removerDaFila(2);

    expect(queue.queue()).toEqual(tracks);
    expect(queue.index()).toBe(0);
  });

  it('adds random catalog tracks up to the requested amount without duplicates', () => {
    player.musicasTotais.set([
      musica('dQw4w9WgXcQ'),
      musica('9bZkp7q19f0'),
      musica('aqz-KE-bpKQ'),
    ]);
    spyOn(Math, 'random').and.returnValue(0.99);

    queue.adicionarAleatorias(2);

    expect(queue.queue()).toHaveSize(2);
    expect(queue.queue().map((track) => track.Link)).toContain(link('dQw4w9WgXcQ'));
    expect(queue.queue().map((track) => track.Link)).toContain(link('9bZkp7q19f0'));
  });

  it('fills only missing metadata from the catalog and updates the current track', () => {
    const trackLink = link('dQw4w9WgXcQ');
    queue.adicionarNaFila(trackLink);

    queue.preencherMetadados([{
      Link: trackLink,
      Obra: '  Título completo  ',
      Artista: '  Artista completo  ',
    }]);

    expect(queue.queue()).toEqual([new Musica('Artista completo', 'Título completo', trackLink)]);
    expect(queue.current()).toEqual({
      id: 'dQw4w9WgXcQ',
      titulo: 'Título completo',
      artista: 'Artista completo',
      link: trackLink,
    });
  });

  it('preserves existing metadata when filling catalog information', () => {
    const trackLink = link('dQw4w9WgXcQ');
    queue.adicionarNaFila(trackLink, { titulo: 'Título existente' });

    queue.preencherMetadados([{
      Link: trackLink,
      Obra: 'Título do catálogo',
      Artista: 'Artista do catálogo',
    }]);

    expect(queue.queue()[0]).toEqual(new Musica('Artista do catálogo', 'Título existente', trackLink));
  });

  it('restores a cached queue and selects its cached current track', () => {
    const first = {
      id: 'dQw4w9WgXcQ',
      titulo: 'Primeira',
      artista: 'Artista',
      link: link('dQw4w9WgXcQ'),
    };
    const second = {
      id: '9bZkp7q19f0',
      titulo: 'Segunda',
      artista: 'Artista',
      link: link('9bZkp7q19f0'),
    };
    window.localStorage.setItem(CURRENT_QUEUE_CACHE_KEY, JSON.stringify({
      queue: [first, second],
      index: 1,
    }));

    queue.restoreQueue();

    expect(queue.queue()).toEqual([
      new Musica('Artista', 'Primeira', first.link),
      new Musica('Artista', 'Segunda', second.link),
    ]);
    expect(queue.index()).toBe(1);
    expect(queue.current()?.link).toBe(second.link);
    expect(player.loadCurrent).toHaveBeenCalledTimes(1);
  });

  it('restores a standalone current track even when it is not in the queue', () => {
    const current = {
      id: 'dQw4w9WgXcQ',
      titulo: 'Avulsa',
      artista: 'Artista',
      link: link('dQw4w9WgXcQ'),
    };
    window.localStorage.setItem(CURRENT_QUEUE_CACHE_KEY, JSON.stringify({
      queue: [],
      index: -1,
      current,
    }));

    queue.restoreQueue();

    expect(queue.queue()).toEqual([]);
    expect(queue.index()).toBe(-1);
    expect(queue.current()).toEqual(current);
  });

  it('ignores malformed cached data and warns instead of throwing', () => {
    const error = spyOn(console, 'error');
    window.localStorage.setItem(CURRENT_QUEUE_CACHE_KEY, '{invalid');

    expect(() => queue.restoreQueue()).not.toThrow();
    expect(error).toHaveBeenCalledWith(
      'Não foi possível ler a fila salva no cache.',
      jasmine.any(SyntaxError),
    );
    expect(queue.queue()).toEqual([]);
  });
});

import { TestBed } from '@angular/core/testing';
import { Musica } from '../../../models/musica.model';
import { PlayerService } from './player.service';
import { QueueService } from './queue/queue.service';

describe('PlayerService', () => {
  const cacheKey = 'arquivo-sombrio.current-queue';
  let player: PlayerService;
  let queue: QueueService;

  beforeEach(() => {
    window.localStorage.removeItem(cacheKey);
    TestBed.configureTestingModule({ providers: [PlayerService, QueueService] });
    player = TestBed.inject(PlayerService);
    queue = TestBed.inject(QueueService);
  });

  afterEach(() => {
    window.localStorage.removeItem(cacheKey);
  });

  it('plays and caches a link without adding it to the queue', () => {
    const link = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const current = {
      id: 'dQw4w9WgXcQ',
      titulo: 'Never Gonna Give You Up',
      artista: 'Rick Astley',
      link,
    };

    expect(queue.playMusicInQueue(link, { titulo: 'Never Gonna Give You Up', artista: 'Rick Astley' })).toBeTrue();
    expect(queue.queue()).toEqual([]);
    expect(queue.index()).toBe(-1);
    expect(player.current()).toEqual(current);
    expect(JSON.parse(window.localStorage.getItem(cacheKey)!)).toEqual({
      queue: [],
      index: -1,
      current,
    });
  });

  it('clears the previous track duration when the current track changes', () => {
    player.duration.set(185);

    player.setCurrent({
      id: 'dQw4w9WgXcQ',
      titulo: 'Never Gonna Give You Up',
      artista: 'Rick Astley',
      link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });

    expect(player.duration()).toBe(0);
  });

  it('keeps the current track separate while adding queued tracks', () => {
    const currentLink = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const queuedLink = 'https://www.youtube.com/watch?v=9bZkp7q19f0';
    queue.playMusicInQueue(currentLink);

    queue.adicionarNaFila(queuedLink, { titulo: 'Gangnam Style', artista: 'PSY' });

    expect(queue.queue()).toEqual([new Musica('PSY', 'Gangnam Style', queuedLink)]);
    expect(player.current()?.link).toBe(currentLink);

    queue.next();

    expect(player.current()?.link).toBe(queuedLink);
  });

  it('plays a temporary queue without replacing the main queue', () => {
    const mainQueue = [
      new Musica('Artista', 'Main track', 'https://youtu.be/aqz-KE-bpKQ'),
    ];
    const temporaryQueue = [
      new Musica('Artista', 'Playlist track 1', 'https://youtu.be/dQw4w9WgXcQ'),
      new Musica('Artista', 'Playlist track 2', 'https://youtu.be/9bZkp7q19f0'),
    ];
    queue.playWholeQueue(mainQueue, 0);

    expect(queue.playTemporaryQueue(temporaryQueue)).toBeTrue();
    expect(queue.queue()).toEqual(mainQueue);
    expect(queue.index()).toBe(0);
    expect(player.current()).toEqual({
      id: 'dQw4w9WgXcQ',
      titulo: 'Playlist track 1',
      artista: 'Artista',
      link: temporaryQueue[0].Link,
    });
    expect(queue.filaTemporariaAtiva()).toBeTrue();

    queue.next();
    expect(player.current()).toEqual({
      id: '9bZkp7q19f0',
      titulo: 'Playlist track 2',
      artista: 'Artista',
      link: temporaryQueue[1].Link,
    });
    expect(queue.queue()).toEqual(mainQueue);

    queue.playWholeQueue(mainQueue, 0);
    expect(player.current()).toEqual({
      id: 'aqz-KE-bpKQ',
      titulo: 'Main track',
      artista: 'Artista',
      link: mainQueue[0].Link,
    });
    expect(queue.filaTemporariaAtiva()).toBeFalse();
  });

  it('restores the cached queue and current track', () => {
    const first = {
      id: 'dQw4w9WgXcQ',
      titulo: 'Never Gonna Give You Up',
      artista: 'Rick Astley',
      link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    };
    const second = {
      id: '9bZkp7q19f0',
      titulo: 'Gangnam Style',
      artista: 'PSY',
      link: 'https://www.youtube.com/watch?v=9bZkp7q19f0',
    };
    window.localStorage.setItem(cacheKey, JSON.stringify({
      queue: [first, second],
      index: 1,
    }));

    queue.restoreQueue();

    expect(queue.queue()).toEqual([
      new Musica('Rick Astley', 'Never Gonna Give You Up', first.link),
      new Musica('PSY', 'Gangnam Style', second.link),
    ]);
    expect(player.current()).toEqual(second);
  });

  it('restores a current track that is not in the queue', () => {
    const current = {
      id: 'dQw4w9WgXcQ',
      titulo: 'Never Gonna Give You Up',
      artista: 'Rick Astley',
      link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    };
    window.localStorage.setItem(cacheKey, JSON.stringify({
      queue: [],
      index: -1,
      current,
    }));

    queue.restoreQueue();

    expect(queue.queue()).toEqual([]);
    expect(queue.index()).toBe(-1);
    expect(player.current()).toEqual(current);
  });

  it('fills missing metadata on playlist tracks from the music catalog', () => {
    const link = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    queue.adicionarNaFila(link);

    queue.preencherMetadados([{
      Artista: 'Rick Astley',
      Obra: 'Never Gonna Give You Up',
      Link: link,
    }]);

    expect(player.current()).toEqual({
      id: 'dQw4w9WgXcQ',
      titulo: 'Never Gonna Give You Up',
      artista: 'Rick Astley',
      link,
    });
  });
});

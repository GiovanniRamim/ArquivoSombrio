import { TestBed } from '@angular/core/testing';
import { PlayerService } from './player.service';

describe('PlayerService', () => {
  const cacheKey = 'arquivo-sombrio.current-queue';
  let player: PlayerService;

  beforeEach(() => {
    window.localStorage.removeItem(cacheKey);
    TestBed.configureTestingModule({ providers: [PlayerService] });
    player = TestBed.inject(PlayerService);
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

    expect(player.playLink(link, { titulo: 'Never Gonna Give You Up', artista: 'Rick Astley' })).toBeTrue();
    expect(player.queue()).toEqual([]);
    expect(player.index()).toBe(-1);
    expect(player.current()).toEqual(current);
    expect(JSON.parse(window.localStorage.getItem(cacheKey)!)).toEqual({
      queue: [],
      index: -1,
      current,
    });
  });

  it('keeps the current track separate while adding queued tracks', () => {
    const currentLink = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const queuedLink = 'https://www.youtube.com/watch?v=9bZkp7q19f0';
    player.playLink(currentLink);

    player.adicionarNaFila(queuedLink, { titulo: 'Gangnam Style', artista: 'PSY' });

    expect(player.queue()).toEqual([{
      id: '9bZkp7q19f0',
      titulo: 'Gangnam Style',
      artista: 'PSY',
      link: queuedLink,
    }]);
    expect(player.current()?.link).toBe(currentLink);

    player.next();

    expect(player.current()?.link).toBe(queuedLink);
  });

  it('plays a temporary queue without replacing the main queue', () => {
    const mainQueue = [{
      id: 'main-track',
      titulo: 'Main track',
      link: 'https://youtu.be/main-track',
    }];
    const temporaryQueue = [
      {
        id: 'playlist-track-1',
        titulo: 'Playlist track 1',
        link: 'https://youtu.be/playlist-track-1',
      },
      {
        id: 'playlist-track-2',
        titulo: 'Playlist track 2',
        link: 'https://youtu.be/playlist-track-2',
      },
    ];
    player.playQueue(mainQueue, 0);

    expect(player.playTemporaryQueue(temporaryQueue)).toBeTrue();
    expect(player.queue()).toEqual(mainQueue);
    expect(player.index()).toBe(0);
    expect(player.current()).toEqual(temporaryQueue[0]);
    expect(player.filaTemporariaAtiva()).toBeTrue();

    player.next();
    expect(player.current()).toEqual(temporaryQueue[1]);
    expect(player.queue()).toEqual(mainQueue);

    player.playQueue(mainQueue, 0);
    expect(player.current()).toEqual(mainQueue[0]);
    expect(player.filaTemporariaAtiva()).toBeFalse();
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

    player.restoreCurrent();

    expect(player.queue()).toEqual([first, second]);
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

    player.restoreCurrent();

    expect(player.queue()).toEqual([]);
    expect(player.index()).toBe(-1);
    expect(player.current()).toEqual(current);
  });

  it('fills missing metadata on playlist tracks from the music catalog', () => {
    const link = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    player.adicionarNaFila(link);

    player.preencherMetadados([{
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

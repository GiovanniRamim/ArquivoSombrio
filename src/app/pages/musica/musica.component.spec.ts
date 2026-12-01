import { TestBed } from '@angular/core/testing';
import { PlayerService } from '../../services/feature/musicPlayer/player.service';
import { MusicaComponent } from './musica.component';

describe('MusicaComponent', () => {
  const cacheKey = 'arquivo-sombrio.current-queue';
  let player: PlayerService;
  let component: MusicaComponent;

  beforeEach(() => {
    window.localStorage.removeItem(cacheKey);
    window.sessionStorage.removeItem('arquivo-sombrio.playlists');
    TestBed.configureTestingModule({
      providers: [PlayerService],
    });
    player = TestBed.inject(PlayerService);
    component = TestBed.runInInjectionContext(() => new MusicaComponent());
  });

  afterEach(() => {
    window.localStorage.removeItem(cacheKey);
    window.sessionStorage.removeItem('arquivo-sombrio.playlists');
  });

  it('adds a song to the player queue with its metadata', () => {
    component.adicionarNaPlaylist({
      Link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      Obra: 'Música A',
      Artista: 'Artista A',
    });

    expect(player.queue()).toEqual([{
      id: 'dQw4w9WgXcQ',
      link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      titulo: 'Música A',
      artista: 'Artista A',
    }]);
  });
});

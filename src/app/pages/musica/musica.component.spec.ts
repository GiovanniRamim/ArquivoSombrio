import { TestBed } from '@angular/core/testing';
import { Musica } from '../../models/musica.model';
import { QueueService } from '../../services/feature/musicPlayer/queue/queue.service';
import { MusicaComponent } from './musica.component';

describe('MusicaComponent', () => {
  const cacheKey = 'arquivo-sombrio.current-queue';
  let queue: QueueService;
  let component: MusicaComponent;

  beforeEach(() => {
    window.localStorage.removeItem(cacheKey);
    window.sessionStorage.removeItem('arquivo-sombrio.playlists');
    TestBed.configureTestingModule({
      providers: [QueueService],
    });
    queue = TestBed.inject(QueueService);
    component = TestBed.runInInjectionContext(() => new MusicaComponent());
  });

  afterEach(() => {
    window.localStorage.removeItem(cacheKey);
    window.sessionStorage.removeItem('arquivo-sombrio.playlists');
  });

  it('adds a song to the player queue with its metadata', () => {
    component.adicionarNaFila({
      Link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      Obra: 'Música A',
      Artista: 'Artista A',
    });

    expect(queue.queue()).toEqual([
      new Musica('Artista A', 'Música A', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ]);
  });

  it('switches the active playlist panel tab with the keyboard', () => {
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight' });
    spyOn(event, 'preventDefault');

    component.navegarAbas(event, 'playlists');

    expect(component.abaSelecionada).toBe('fila');
    expect(event.preventDefault).toHaveBeenCalled();
  });
});

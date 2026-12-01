import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { Musica } from '../../../models/musica.model';
import { Playlist } from '../../../models/playlist.model';
import { PlaylistService } from '../../../services/feature/musicPlayer/playlist/playlist.service';
import { ModalComponent } from '../../components/modal/modal.component';

import { PlaylistComponent } from './playlist.component';

describe('PlaylistComponent', () => {
  const playlist = new Playlist('playlist-teste', 'Favoritas', [
    new Musica('Artista teste', 'Música teste', 'https://youtu.be/dQw4w9WgXcQ'),
  ]);
  let playlistService: jasmine.SpyObj<PlaylistService>;
  let component: PlaylistComponent;
  let fixture: ComponentFixture<PlaylistComponent>;

  beforeEach(async () => {
    playlistService = jasmine.createSpyObj<PlaylistService>(
      'PlaylistService',
      [
        'criarPlaylist',
        'salvarPlaylist',
        'abrirPlaylist',
        'tocarPlaylist',
        'renomearPlaylist',
        'exportarPlaylist',
        'deletarPlaylist',
        'exportarPlaylists',
        'retirarDaPlaylist',
      ],
      {
        playlists: of([playlist]),
        playlistAtual: of(playlist),
      },
    );

    await TestBed.configureTestingModule({
      imports: [PlaylistComponent],
      providers: [{ provide: PlaylistService, useValue: playlistService }],
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlaylistComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens the selected playlist modal and displays its songs', () => {
    playlistService.abrirPlaylist.and.returnValue(true);

    component.abrirPlaylistSalva(playlist);
    fixture.detectChanges();

    const modal = fixture.debugElement.query(By.directive(ModalComponent))
      .componentInstance as ModalComponent;

    expect(playlistService.abrirPlaylist).toHaveBeenCalledWith(playlist);
    expect(modal.aberto).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Música teste');
  });

  it('keeps the songs modal closed if the playlist cannot be opened', () => {
    playlistService.abrirPlaylist.and.returnValue(false);

    component.abrirPlaylistSalva(playlist);
    fixture.detectChanges();

    const modal = fixture.debugElement.query(By.directive(ModalComponent))
      .componentInstance as ModalComponent;

    expect(modal.aberto).toBeFalse();
  });

  it('starts the selected playlist without changing the current queue', () => {
    playlistService.tocarPlaylist.and.returnValue(true);

    component.tocarPlaylistSalva(playlist);

    expect(playlistService.tocarPlaylist).toHaveBeenCalledWith(playlist);
    expect(component.mensagemPlaylists).toContain('sem alterar a fila atual');
  });

  it('removes a song from the playlist shown in the modal', () => {
    const remover = fixture.nativeElement.querySelector(
      'arq-button[playlistRemover] button',
    ) as HTMLButtonElement;

    remover.click();

    expect(playlistService.retirarDaPlaylist).toHaveBeenCalledWith(playlist.musicas[0], playlist);
  });
});

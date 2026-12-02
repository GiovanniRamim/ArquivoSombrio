import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Musica } from '../../../models/musica.model';
import { Playlist } from '../../../models/playlist.model';
import { PlaylistService } from '../../../services/feature/musicPlayer/playlist/playlist.service';
import { PlaylistAdicionarDirective } from '../../../directives/feature/playlist/playlistAdicionar.directive';

import { ButtonComponent } from './button.component';
import { OpenModalDirective } from '../../../directives/feature/open-modal.directive';

const playlist = new Playlist('playlist-id', 'Favoritas');

@Component({
  standalone: true,
  imports: [ButtonComponent, OpenModalDirective],
  template: `
    <arq-button open-modal rotulo="Ações">
      <span>Conteúdo do modal</span>
    </arq-button>
  `
})
class ButtonProjectionHostComponent {}

@Component({
  standalone: true,
  imports: [ButtonComponent, PlaylistAdicionarDirective],
  template: '<arq-button adicionarPlaylist [musica]="musica"></arq-button>',
})
class PlaylistAdicionarHostComponent {
  readonly musica = new Musica('Artista', 'Obra', 'https://youtu.be/dQw4w9WgXcQ');
}

describe('ButtonComponent', () => {
  let component: ButtonComponent;
  let fixture: ComponentFixture<ButtonComponent>;
  let playlistService: jasmine.SpyObj<PlaylistService>;

  beforeEach(async () => {
    playlistService = jasmine.createSpyObj<PlaylistService>(
      'PlaylistService',
      ['adicionarEmPlaylist'],
      { playlists: of([playlist]) },
    );
    playlistService.adicionarEmPlaylist.and.returnValue(true);

    await TestBed.configureTestingModule({
      imports: [ButtonComponent, ButtonProjectionHostComponent, PlaylistAdicionarHostComponent],
      providers: [{ provide: PlaylistService, useValue: playlistService }],
    })
    .compileComponents();

    fixture = TestBed.createComponent(ButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('projects open-modal content into the modal', () => {
    const hostFixture = TestBed.createComponent(ButtonProjectionHostComponent);
    hostFixture.detectChanges();

    const button = hostFixture.nativeElement.querySelector('.arq-button') as HTMLButtonElement;
    button.click();
    hostFixture.detectChanges();

    expect(hostFixture.nativeElement.querySelector('.modal-corpo').textContent).toContain('Conteúdo do modal');
    expect(hostFixture.nativeElement.querySelector('app-modal').classList).toContain('aberto');
  });

  it('renders the playlist selector and saves the music from its directive', () => {
    const hostFixture = TestBed.createComponent(PlaylistAdicionarHostComponent);
    hostFixture.detectChanges();

    const button = hostFixture.nativeElement.querySelector('.arq-button') as HTMLButtonElement;
    button.click();
    hostFixture.detectChanges();

    const selector = hostFixture.nativeElement.querySelector('app-playlist-selector') as HTMLElement;
    expect(selector.textContent).toContain('Favoritas');

    const playlistOption = selector.querySelector('button') as HTMLButtonElement;
    playlistOption.click();
    hostFixture.detectChanges();

    expect(playlistService.adicionarEmPlaylist)
      .toHaveBeenCalledWith(hostFixture.componentInstance.musica, playlist);
    expect(hostFixture.nativeElement.querySelector('app-modal').classList).not.toContain('aberto');
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Playlist } from '../../../models/playlist.model';
import { PlaylistSelectorComponent } from './playlist-selector.component';

describe('PlaylistSelectorComponent', () => {
  let component: PlaylistSelectorComponent;
  let fixture: ComponentFixture<PlaylistSelectorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlaylistSelectorComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(PlaylistSelectorComponent);
    component = fixture.componentInstance;
  });

  it('displays the available playlists', () => {
    component.playlists = [new Playlist('playlist-1', 'Favoritas')];

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Favoritas (0 músicas)');
  });

  it('emits the selected playlist', () => {
    const playlist = new Playlist('playlist-1', 'Favoritas');
    component.playlists = [playlist];
    const selection = jasmine.createSpy('selection');
    component.playlistSelecionada.subscribe(selection);

    fixture.detectChanges();
    fixture.nativeElement.querySelector('button').click();

    expect(selection).toHaveBeenCalledOnceWith(playlist);
  });

  it('shows an empty state when there are no playlists', () => {
    component.playlists = [];

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhuma playlist salva.');
  });
});

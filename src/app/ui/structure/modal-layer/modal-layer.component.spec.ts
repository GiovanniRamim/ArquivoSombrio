import { TestBed } from '@angular/core/testing';
import { ModalLayerComponent } from './modal-layer.component';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';

describe('ModalLayerComponent', () => {
  let component: ModalLayerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalLayerComponent],
      providers: [PlayerService],
    }).compileComponents();

    const fixture = TestBed.createComponent(ModalLayerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start with all modals closed', () => {
    expect(component.playerAberto).toBeFalse();
    expect(component.videoAberto).toBeFalse();
    expect(component.filaAberta).toBeFalse();
    expect(component.playlistsAberta).toBeFalse();
  });

  it('should open and close the player modal', () => {
    component.abrirPlayer();
    expect(component.playerAberto).toBeTrue();
    component.fecharPlayer();
    expect(component.playerAberto).toBeFalse();
  });

  it('should open and close the queue modal', () => {
    component.abrirFila();
    expect(component.filaAberta).toBeTrue();
    component.fecharFila();
    expect(component.filaAberta).toBeFalse();
  });

  it('should open and close the playlists modal', () => {
    component.abrirPlaylists();
    expect(component.playlistsAberta).toBeTrue();
    component.fecharPlaylists();
    expect(component.playlistsAberta).toBeFalse();
  });
});

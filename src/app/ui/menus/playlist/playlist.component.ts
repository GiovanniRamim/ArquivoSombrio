import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Playlist } from '../../../models/playlist.model';
import { PlaylistService } from '../../../services/feature/musicPlayer/playlist/playlist.service';

@Component({
  selector: 'app-playlist',
  standalone: true,
  imports: [],
  templateUrl: './playlist.component.html',
  styleUrl: './playlist.component.css'
})
export class PlaylistComponent {
  private readonly playlistService = inject(PlaylistService);
  readonly playlists = toSignal(this.playlistService.playlists, { initialValue: [] as Playlist[] });
  readonly playlistAtual = toSignal(this.playlistService.playlistAtual, { initialValue: null as Playlist | null });

  mensagemPlaylists = '';

  criarPlaylist(): void {
    const playlist = this.playlistService.criarPlaylist();
    this.mensagemPlaylists = playlist
      ? `Playlist "${playlist.nome}" criada e aberta.`
      : 'Não foi possível criar a playlist.';
  }

  salvarFilaComoPlaylist(): void {
    const playlist = this.playlistService.salvarPlaylist();
    this.mensagemPlaylists = playlist
      ? `Fila salva como "${playlist.nome}".`
      : 'Não foi possível salvar a fila como playlist.';
  }

  abrirPlaylistSalva(playlist: Playlist): void {
    this.mensagemPlaylists = this.playlistService.abrirPlaylist(playlist)
      ? `Playlist "${playlist.nome}" aberta.`
      : 'Não foi possível abrir a playlist.';
  }

  renomearPlaylistSalva(playlist: Playlist): void {
    const nome = window.prompt('Novo nome da playlist:', playlist.nome);
    if (nome === null) return;
    this.mensagemPlaylists = this.playlistService.renomearPlaylist(nome, playlist)
      ? 'Playlist renomeada.'
      : 'Informe um nome válido para a playlist.';
  }

  exportarPlaylistSalva(playlist: Playlist): void {
    this.mensagemPlaylists = this.playlistService.exportarPlaylist(playlist)
      ? `Exportando "${playlist.nome}".`
      : 'Não foi possível exportar a playlist.';
  }

  deletarPlaylistSalva(playlist: Playlist): void {
    this.mensagemPlaylists = this.playlistService.deletarPlaylist(playlist)
      ? `Playlist "${playlist.nome}" deletada.`
      : 'Não foi possível deletar a playlist.';
  }

  exportarPlaylistAtual(): void {
    this.playlistService.exportarPlaylists();
  }
}

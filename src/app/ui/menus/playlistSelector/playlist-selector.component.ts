import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Playlist } from '../../../models/playlist.model';

@Component({
  selector: 'app-playlist-selector',
  standalone: true,
  templateUrl: './playlist-selector.component.html',
  styleUrl: './playlist-selector.component.css'
})
export class PlaylistSelectorComponent {
  @Input({ required: true }) playlists: Playlist[] = [];
  @Output() playlistSelecionada = new EventEmitter<Playlist>();
}

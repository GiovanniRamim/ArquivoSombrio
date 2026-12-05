import { Component, inject } from '@angular/core';
import { TabelaComponent, AcaoLinha } from '../../ui/components/tabela/tabela.component';
import { Musica } from '../../models/musica.model';
import { PlaylistService } from '../../services/feature/musicPlayer/playlist/playlist.service';
import { QueueService } from '../../services/feature/musicPlayer/queue/queue.service';
import { ModalComponent } from '../../ui/components/modal/modal.component';
import { PlaylistComponent } from '../../ui/feature/playlist/playlist.component';
import { MusicPlayerComponent } from '../../ui/feature/music-player/music-player.component';
import { QueueComponent } from '../../ui/feature/queue/queue.component';

@Component({
  selector: 'app-musica',
  standalone: true,
  imports: [TabelaComponent, ModalComponent, PlaylistComponent, MusicPlayerComponent, QueueComponent],
  templateUrl: './musica.component.html',
  styleUrl: './musica.component.css',
})
export class MusicaComponent {
  caminho = 'assets/musica.csv';
  private readonly queueService = inject(QueueService);
  private readonly playlistService = inject(PlaylistService);

  tocar = (musica: any) => {
    this.queueService.playMusicInQueue(musica.Link, {
      titulo: musica.Obra ?? musica.Nome,
      artista: musica.Artista,
    });
  };

  adicionarNaPlaylist = (musica: Record<string, string>) => {
    this.queueService.adicionarNaFila(musica['Link'], {
      titulo: musica['Obra'] ?? musica['Nome'],
      artista: musica['Artista'],
    });
  };

  alternarNaPlaylistAtual = (musica: Record<string, string>) => {
    this.playlistService.alternarMusicaNaPlaylist(this.converterMusica(musica));
  };

  private converterMusica(musica: Record<string, string>): Musica {
    return new Musica(
      musica['Artista'] ?? '',
      musica['Obra'] ?? musica['Nome'] ?? '',
      musica['Link'] ?? '',
    );
  }

  private rotuloPlaylistAtual(musica: Record<string, string>): string {
    return this.playlistService.estaNaPlaylistAtual(this.converterMusica(musica))
      ? 'Retirar da playlist atual'
      : 'Adicionar à playlist atual';
  }

  private iconePlaylistAtual(musica: Record<string, string>): string {
    return this.playlistService.estaNaPlaylistAtual(this.converterMusica(musica)) ? '−' : '＋';
  }

  acoes: AcaoLinha[] = [
    { rotulo: 'Play', icone: '▶', executar: (linha) => this.tocar(linha) },
    { rotulo: 'Acessar no YouTube', icone: '↗', executar: (linha) => window.open(linha['Link'], '_blank', 'noopener') },
    {
      rotulo: (linha) => this.rotuloPlaylistAtual(linha),
      icone: (linha) => this.iconePlaylistAtual(linha),
      executar: (linha) => this.alternarNaPlaylistAtual(linha),
      desabilitada: () => !this.playlistService.obterPlaylistAtual(),
    },
    { rotulo: 'Adicionar à fila', icone: '➕', executar: (linha) => this.adicionarNaPlaylist(linha) },
  ];
}

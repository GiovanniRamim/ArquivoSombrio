import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavHorizontalComponent } from './ui/components/nav-horizontal/nav-horizontal.component';
import { SubsectionsComponent } from './ui/components/subsections/subsections.component';
import { ModalLayerComponent } from './ui/structure/modal-layer/modal-layer.component';
import { DataService } from './services/data/data.service';
import { QueueService } from './services/feature/musicPlayer/queue/queue.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavHorizontalComponent, ModalLayerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  constructor(queue: QueueService, data: DataService) {
    queue.restoreQueue();
    if (!queue.queue().some((musica) => !musica.Obra.trim() || !musica.Artista.trim())) return;

    void data.extrair('assets/musica.csv')
      .then(({ linhas }) => queue.preencherMetadados(linhas))
      .catch((error: unknown) => {
        console.error('Não foi possível carregar os metadados da playlist.', error);
      });
  }
}

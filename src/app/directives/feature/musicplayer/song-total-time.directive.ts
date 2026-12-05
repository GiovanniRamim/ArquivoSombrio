import { Directive, computed, inject } from '@angular/core';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { formatarDuracao } from '../../../utils/format-duration';

@Directive({
  selector: '[songTotalTime]',
  standalone: true,
  host: {
    '[textContent]': 'tempo()',
  },
})
export class SongTotalTimeDirective {
  private readonly player = inject(PlayerService);

  readonly tempo = computed(() => formatarDuracao(this.player.duration()));
}

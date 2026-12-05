import { Directive, computed, inject } from '@angular/core';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { formatarDuracao } from '../../../utils/format-duration';

@Directive({
  selector: '[songCurrentTime]',
  standalone: true,
  host: {
    '[textContent]': 'tempo()',
  },
})
export class SongCurrentTimeDirective {
  private readonly player = inject(PlayerService);

  readonly tempo = computed(() => formatarDuracao(this.player.currentTime()));
}

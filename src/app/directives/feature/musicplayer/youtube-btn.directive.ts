import { Directive, HostListener, computed, forwardRef, inject, signal } from '@angular/core';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { AcaoBotao, DIRECTIVE_BUTTON } from '../../../ui/components/button/directive-button.token';

@Directive({
  selector: '[youtube-btn]',
  standalone: true,
  providers: [
    { provide: DIRECTIVE_BUTTON, useExisting: forwardRef(() => YoutubeBtnDirective), multi: true },
  ],
})
export class YoutubeBtnDirective implements AcaoBotao {
  private readonly player = inject(PlayerService);

  readonly aberto = signal(false);
  readonly icone = signal('▣');
  readonly habilitado = computed(() => !!this.player.current());

  get tituloVideo(): string {
    return this.player.current()?.titulo || 'Vídeo da música atual';
  }

  onClick(): boolean {
    if (!this.habilitado()) return false;

    this.aberto.set(true);
    return true;
  }

  fechar(): void {
    this.aberto.set(false);
  }

  inicializarPlayer(): Promise<void> {
    return this.player.init('yt-player');
  }

  atualizarTamanhoVideo(): void {
    const width = Math.min(640, Math.max(200, window.innerWidth - 32));
    const height = Math.max(200, Math.round(width * 9 / 16));
    this.player.setVideoSize(width, height);
  }

  @HostListener('window:resize')
  redimensionarModal(): void {
    if (this.aberto()) this.atualizarTamanhoVideo();
  }
}

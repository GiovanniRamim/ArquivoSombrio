import { AfterViewInit, Component, EventEmitter, HostListener, Input, Output, ViewChild, computed, effect, inject } from '@angular/core';
import { DIRECTIVE_BUTTON } from './directive-button.token';
import { WmpButtonDirective } from '../../../directives/feature/modalButton.directive';
import { PlaylistAdicionarDirective } from '../../../directives/feature/playlist/playlistAdicionar.directive';
import { YoutubeBtnDirective } from '../../../directives/feature/musicplayer/youtube-btn.directive';
import { ModalComponent } from '../modal/modal.component';
import { PlaylistSelectorComponent } from '../../feature/playlistSelector/playlist-selector.component';

@Component({
  selector: 'arq-button',
  standalone: true,
  imports: [ModalComponent, PlaylistSelectorComponent],
  templateUrl: './button.component.html',
  styleUrl: './button.component.css',
})
export class WmpButtonComponent implements AfterViewInit {
  /** Texto fixo do botão; se ausente, usa o ícone da diretiva. */
  @Input() rotulo?: string;

  @Input() buttonId?: string;
  @Input() buttonRole?: string;
  @Input() buttonTabIndex?: number;
  @Input() ariaControls?: string;
  @Input() ariaSelected?: boolean;

  /** Apenas a primeira diretiva do elemento; null se não houver. */
  readonly directive = inject(DIRECTIVE_BUTTON, { self: true, optional: true })?.[0] ?? null;

  /** Diretiva que abre um modal com conteúdo projetado, se presente. */
  readonly openModal = this.directive instanceof WmpButtonDirective ? this.directive : null;

  /** Conteúdo especializado do modal para adicionar uma música a uma playlist. */
  readonly playlistAdicionar = this.directive instanceof PlaylistAdicionarDirective
    ? this.directive
    : null;

  /** Diretiva que abre o modal do vídeo, se presente. */
  readonly youtubeBtn = this.directive instanceof YoutubeBtnDirective ? this.directive : null;

  /** Ícone reativo: acompanha o signal da diretiva escolhida. */
  readonly icone = computed(() => this.directive?.icone() ?? '');

  /** Texto exibido: o rótulo informado ou o ícone da diretiva. */
  readonly texto = computed(() => this.rotulo ?? this.icone());

  /** Modal acionado pelo botão. */
  @ViewChild(ModalComponent) modal?: ModalComponent;

  /** Disparado ao clicar no botão interno, após a ação da diretiva. */
  @Output() acionar = new EventEmitter<void>();

  constructor() {
    // sincroniza o modal com o estado `aberto` da diretiva
    effect(() => {
      const aberto = this.openModal?.aberto() ?? this.youtubeBtn?.aberto() ?? false;
      if (!this.modal) return;
      if (aberto) {
        this.modal.abrir();
        this.youtubeBtn?.atualizarTamanhoVideo();
      } else {
        this.modal.fechar();
      }
    });
  }

  ngAfterViewInit(): void {
    if (this.youtubeBtn) void this.youtubeBtn.inicializarPlayer();
  }

  onClick(): void {
    this.directive?.onClick();
    this.acionar.emit();
  }

  /** Esc fecha o menu aberto deste botão. */
  @HostListener('document:keydown.escape')
  onEsc(): void {
    this.fecharModal();
  }

  fecharModal(): void {
    this.openModal?.fechar();
    this.youtubeBtn?.fechar();
  }
}

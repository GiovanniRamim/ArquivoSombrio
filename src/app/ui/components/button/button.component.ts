import { Component, EventEmitter, HostListener, Input, Output, ViewChild, computed, effect, inject } from '@angular/core';
import { DIRECTIVE_BUTTON } from './directive-button.token';
import { DropdownDirective } from '../../directives/button/dropdown.directive';
import { ModalComponent } from '../modal/modal.component';

@Component({
  selector: 'arq-button',
  standalone: true,
  imports: [ModalComponent],
  templateUrl: './button.component.html',
  styleUrl: './button.component.css'
})
export class ButtonComponent {
  /** Texto fixo do botão; se ausente, usa o ícone da diretiva. */
  @Input() rotulo?: string;

  /** Apenas a primeira diretiva do elemento; null se não houver. */
  readonly directive = inject(DIRECTIVE_BUTTON, { self: true, optional: true })?.[0] ?? null;

  /** Diretiva dropdown, se o elemento tiver uma. */
  readonly dropdown = this.directive instanceof DropdownDirective ? this.directive : null;

  /** Ícone reativo: acompanha o signal da diretiva escolhida. */
  readonly icone = computed(() => this.directive?.icone() ?? '');

  /** Texto exibido: o rótulo informado ou o ícone da diretiva. */
  readonly texto = computed(() => this.rotulo ?? this.icone());

  /** Modal que exibe as opções do dropdown. */
  @ViewChild(ModalComponent) modal?: ModalComponent;

  /** Disparado ao clicar no botão interno, após a ação da diretiva. */
  @Output() acionar = new EventEmitter<void>();

  constructor() {
    // sincroniza o modal com o estado `aberto` da diretiva
    effect(() => {
      const aberto = this.dropdown?.aberto() ?? false;
      if (!this.modal) return;
      if (aberto) this.modal.abrir();
      else this.modal.fechar();
    });
  }

  onClick(): void {
    this.directive?.onClick();
    this.modal?.alignWithMouse();
    this.acionar.emit();
  }

  /** Esc fecha o menu aberto deste botão. */
  @HostListener('document:keydown.escape')
  onEsc(): void {
    this.dropdown?.fechar();
  }
}

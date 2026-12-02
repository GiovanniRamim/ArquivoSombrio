import { Directive, forwardRef, input, signal } from '@angular/core';
import { AcaoBotao, DIRECTIVE_BUTTON } from '../../ui/components/button/directive-button.token';

@Directive({
  selector: '[open-modal]',
  exportAs: 'openModal',
  standalone: true,
  providers: [
    { provide: DIRECTIVE_BUTTON, useExisting: forwardRef(() => OpenModalDirective), multi: true },
  ],
})
export class OpenModalDirective implements AcaoBotao {
  /** Estado do modal: aberto ou fechado. */
  readonly aberto = signal(false);

  /** Impede a abertura quando a ação não está disponível. */
  readonly habilitado = input(true);

  /** Ícone fixo do botão. */
  readonly icone = signal('▾');

  /** Alterna o modal ao clicar no botão. */
  onClick(): boolean {
    if (!this.habilitado()) return false;

    this.aberto.update((v) => !v);
    return true;
  }

  /** Fecha o modal (Esc ou clique no X). */
  fechar(): void {
    this.aberto.set(false);
  }
}

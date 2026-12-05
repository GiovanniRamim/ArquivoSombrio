import { Directive, forwardRef, input, signal } from '@angular/core';
import { AcaoBotao, DIRECTIVE_BUTTON } from '../../ui/components/button/directive-button.token';

@Directive({
  selector: '[open-modal]',
  exportAs: 'openModal',
  standalone: true,
  providers: [
    { provide: DIRECTIVE_BUTTON, useExisting: forwardRef(() => WmpButtonDirective), multi: true },
  ],
})
export class WmpButtonDirective implements AcaoBotao {
  /** Estado do modal: aberto ou fechado. */
  readonly aberto = signal(false);

  /** Impede a abertura quando a ação não está disponível. */
  readonly habilitado = input(true);

  /** Configura a aparência e o fechamento do modal aberto por esta diretiva. */
  readonly fundoTransparente = input(false);
  readonly fecharAoClicarFora = input(false);
  readonly mostrarBotaoFechar = input(true);

  /** Ícone fixo do botão. */
  readonly icone = signal('▾');

  /** Alterna o modal ao clicar no botão. */
  onClick(): boolean {
    if (!this.habilitado()) return false;

    this.aberto.update((v) => !v);
    return true;
  }

  /** Fecha o modal aberto por esta diretiva. */
  fechar(): void {
    this.aberto.set(false);
  }
}

import { Directive, forwardRef, input, signal } from '@angular/core';
import { AcaoBotao, DIRECTIVE_BUTTON } from '../../components/button/directive-button.token';

export interface OpcaoDropdown {
  rotulo: string;
  acao: () => void;
}

@Directive({
  selector: '[dropdown]',
  standalone: true,
  providers: [
    { provide: DIRECTIVE_BUTTON, useExisting: forwardRef(() => DropdownDirective), multi: true },
  ],
})
export class DropdownDirective implements AcaoBotao {
  /** Opções exibidas no menu, cada uma com sua ação. */
  readonly opcoes = input<OpcaoDropdown[]>([]);

  /** Estado do menu: aberto ou fechado. */
  readonly aberto = signal(false);

  /** Ícone fixo do botão. */
  readonly icone = signal('▾');

  /** Alterna o menu ao clicar no botão. */
  onClick(): boolean {
    this.aberto.update((v) => !v);
    return true;
  }

  /** Executa a ação escolhida e fecha o menu. */
  selecionar(opcao: OpcaoDropdown): void {
    opcao.acao();
    this.fechar();
  }

  /** Fecha o menu (Esc, clique no X ou escolha de opção). */
  fechar(): void {
    this.aberto.set(false);
  }
}

import { Component, ElementRef, EventEmitter, HostBinding, HostListener, Input, Output } from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.css',
})
export class ModalComponent {
  /** Indica se o modal está visível. */
  aberto = false;

  /** Exibe o modal sem fundo, borda ou sombra. */
  @Input() fundoTransparente = false;

  /** Fecha o modal quando ocorre um clique fora dele. */
  @Input() fecharAoClicarFora = false;

  /** Controla a exibição do botão X no cabeçalho. */
  @Input() mostrarBotaoFechar = true;

  /** Emitido quando o usuário fecha o modal pelo botão X ou fora dele. */
  @Output() fechado = new EventEmitter<void>();

  /** Posição em pixels após arraste; `null` mantém a posição padrão do CSS. */
  esquerda: number | null = null;
  topo: number | null = null;

  private arrastando = false;
  private deslocamentoX = 0;
  private deslocamentoY = 0;

  /** Última posição vertical conhecida do ponteiro na janela. */
  private ponteiroY = 0;

    /*Última posição horizontal conhecida do ponteiro na janela. */
  private ponteiroX = 0;
  private modalAbertoAntesDaInteracao: boolean | null = null;

  constructor(private readonly elemento: ElementRef<HTMLElement>) {}

  /** Classe `aberto` aplicada ao próprio host, usada pelo CSS de quem projeta conteúdo. */
  @HostBinding('class.aberto')
  get estaAberto(): boolean {
    return this.aberto;
  }

  @HostBinding('class.fundo-transparente')
  get temFundoTransparente(): boolean {
    return this.fundoTransparente;
  }

  @HostBinding('style.left.px')
  get esquerdaEstilo(): number | null {
    return this.esquerda;
  }

  @HostBinding('style.top.px')
  get topoEstilo(): number | null {
    return this.topo;
  }

  @HostBinding('style.right')
  get direitaEstilo(): string | null {
    return this.esquerda === null ? null : 'auto';
  }

  @HostBinding('style.bottom')
  get inferiorEstilo(): string | null {
    return this.topo === null ? null : 'auto';
  }

  /** Abre o modal e garante que ele esteja dentro da janela. */
  abrir(): void {
    this.aberto = true;
      requestAnimationFrame(() => {
        this.topo = this.ponteiroY;
        this.esquerda = this.ponteiroX;


        this.ajustarParaJanela();
      });
  }

  /** Fecha o modal e restaura a posição padrão. */
  fechar(): void {
    this.aberto = false;
    this.arrastando = false;
    this.esquerda = null;
    this.topo = null;
  }

  /** Fecha por uma ação do usuário e avisa quem usa o modal. */
  fecharPeloUsuario(): void {
    this.fechar();
    this.fechado.emit();
  }

  @HostListener('document:pointerdown')
  registrarEstadoAoPressionar(): void {
    this.modalAbertoAntesDaInteracao = this.aberto;
  }

  @HostListener('document:keydown', ['$event'])
  registrarEstadoAoTeclar(evento: KeyboardEvent): void {
    if (evento.key === 'Enter' || evento.key === ' ') {
      this.modalAbertoAntesDaInteracao = this.aberto;
    }
  }

  @HostListener('document:click', ['$event'])
  tratarCliqueFora(evento: MouseEvent): void {
    const estavaAberto = this.modalAbertoAntesDaInteracao ?? this.aberto;
    this.modalAbertoAntesDaInteracao = null;
    const alvo = evento.target;
    if (
      estavaAberto &&
      this.aberto &&
      this.fecharAoClicarFora &&
      alvo instanceof Node &&
      !this.elemento.nativeElement.contains(alvo)
    ) {
      this.fecharPeloUsuario();
    }
  }

  /** Inicia o arraste ao pressionar o cabeçalho (ignora cliques em botões). */
  aoPressionar(evento: PointerEvent): void {
    if (evento.button !== 0) return;
    if (evento.target instanceof Element && evento.target.closest('button')) return;

    const bounds = this.elemento.nativeElement.getBoundingClientRect();
    this.esquerda = bounds.left;
    this.topo = bounds.top;
    this.deslocamentoX = evento.clientX - bounds.left;
    this.deslocamentoY = evento.clientY - bounds.top;
    this.arrastando = true;

    if (evento.currentTarget instanceof HTMLElement) {
      evento.currentTarget.setPointerCapture(evento.pointerId);
    }
    evento.preventDefault();
  }

  @HostListener('document:pointermove', ['$event'])
  mover(evento: PointerEvent): void {
    this.ponteiroY = evento.clientY;
    this.ponteiroX = evento.clientX;
    if (!this.arrastando || !this.aberto) return;

    const bounds = this.elemento.nativeElement.getBoundingClientRect();
    this.esquerda = this.limitar(evento.clientX - this.deslocamentoX, window.innerWidth - bounds.width);
    this.topo = this.limitar(evento.clientY - this.deslocamentoY, window.innerHeight - bounds.height);
  }

  @HostListener('document:pointerup')
  parar(): void {
    this.arrastando = false;
  }

  @HostListener('window:resize')
  ajustarParaJanela(): void {
    if (!this.aberto || this.esquerda === null || this.topo === null) return;

    const bounds = this.elemento.nativeElement.getBoundingClientRect();
    this.esquerda = this.limitar(this.esquerda, window.innerWidth - bounds.width);
    this.topo = this.limitar(this.topo, window.innerHeight - bounds.height);
  }

  private limitar(valor: number, maximo: number): number {
    return Math.min(Math.max(0, maximo), Math.max(0, valor));
  }
}

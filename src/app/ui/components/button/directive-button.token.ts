import { InjectionToken, Signal } from '@angular/core';

/** Contrato que toda diretiva aplicada a um arq-button deve cumprir. */
export interface AcaoBotao {
  readonly icone: Signal<string>;
  onClick(): boolean | void;
}

/** Token multi-provider: cada diretiva se registra aqui no próprio elemento. */
export const DIRECTIVE_BUTTON = new InjectionToken<AcaoBotao[]>('DIRECTIVE_BUTTON');

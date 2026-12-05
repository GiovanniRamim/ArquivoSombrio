import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DataService } from '../../../services/data/data.service';
import { TabelaComponent } from './tabela.component';

@Component({
  standalone: true,
  imports: [TabelaComponent],
  template: `
    <app-tabela>
      <ng-template #acoes let-linha>
        <span class="conteudo-projetado">{{ linha['Obra'] }}</span>
      </ng-template>
    </app-tabela>
  `,
})
class TabelaComTemplateProjetadoHostComponent {}

describe('TabelaComponent', () => {
  let fixture: ComponentFixture<TabelaComTemplateProjetadoHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TabelaComTemplateProjetadoHostComponent],
      providers: [{ provide: DataService, useValue: { extrair: jasmine.createSpy('extrair') } }],
    }).compileComponents();

    fixture = TestBed.createComponent(TabelaComTemplateProjetadoHostComponent);
    fixture.detectChanges();

    const tabela = fixture.debugElement
      .query(By.directive(TabelaComponent))
      .componentInstance as TabelaComponent;
    tabela.dados = {
      colunas: ['Obra', 'Link'],
      linhas: [{ Obra: 'Música atual', Link: 'https://example.test/video' }],
    };
    fixture.detectChanges();
  });

  it('renders the projected template with the current row in place of its link', () => {
    expect(fixture.nativeElement.querySelector('.conteudo-projetado').textContent)
      .toBe('Música atual');
    expect(fixture.nativeElement.querySelector('.tabela-wrapper').textContent)
      .not.toContain('https://example.test/video');
  });
});

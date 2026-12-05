import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Musica } from '../../../models/musica.model';
import { QueueComponent } from './queue.component';

describe('QueueComponent', () => {
  let component: QueueComponent;
  let fixture: ComponentFixture<QueueComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QueueComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(QueueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('maps queue songs into table rows', () => {
    component.queue.queue.set([
      new Musica('Artista', 'Obra', 'https://www.youtube.com/watch?v=abc123'),
    ]);
    fixture.detectChanges();

    expect(component.dadosFila()).toEqual({
      colunas: ['Artista', 'Obra', 'Link'],
      linhas: [{ Artista: 'Artista', Obra: 'Obra', Link: 'https://www.youtube.com/watch?v=abc123' }],
    });
    expect(fixture.nativeElement.querySelector('tbody').textContent).toContain('Obra');
  });
});

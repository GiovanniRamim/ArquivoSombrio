import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalComponent } from './modal.component';

describe('ModalComponent', () => {
  let component: ModalComponent;
  let fixture: ComponentFixture<ModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('applies the transparent background class when configured', () => {
    fixture.componentRef.setInput('fundoTransparente', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.classList).toContain('fundo-transparente');
  });

  it('shows the close button by default and hides it when configured', () => {
    component.aberto = true;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.modal-fechar')).not.toBeNull();

    fixture.componentRef.setInput('mostrarBotaoFechar', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.modal-fechar')).toBeNull();
  });

  it('closes and emits when pressing outside if configured', () => {
    const fechado = jasmine.createSpy('fechado');
    component.fechado.subscribe(fechado);
    component.aberto = true;
    fixture.componentRef.setInput('fecharAoClicarFora', true);
    fixture.detectChanges();

    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(component.aberto).toBeFalse();
    expect(fechado).toHaveBeenCalledTimes(1);
  });

  it('does not close when pressing inside or when outside closing is disabled', () => {
    component.aberto = true;
    fixture.detectChanges();

    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(component.aberto).toBeTrue();

    fixture.componentRef.setInput('fecharAoClicarFora', true);
    fixture.detectChanges();
    const corpo = fixture.nativeElement.querySelector('.modal-corpo');
    corpo.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    corpo.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(component.aberto).toBeTrue();
  });
});

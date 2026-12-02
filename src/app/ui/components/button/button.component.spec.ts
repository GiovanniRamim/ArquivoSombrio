import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ButtonComponent } from './button.component';
import { OpenModalDirective } from '../../../directives/feature/open-modal.directive';

@Component({
  standalone: true,
  imports: [ButtonComponent, OpenModalDirective],
  template: `
    <arq-button open-modal rotulo="Ações">
      <span>Conteúdo do modal</span>
    </arq-button>
  `
})
class ButtonProjectionHostComponent {}

describe('ButtonComponent', () => {
  let component: ButtonComponent;
  let fixture: ComponentFixture<ButtonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonComponent, ButtonProjectionHostComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('projects open-modal content into the modal', () => {
    const hostFixture = TestBed.createComponent(ButtonProjectionHostComponent);
    hostFixture.detectChanges();

    const button = hostFixture.nativeElement.querySelector('.arq-button') as HTMLButtonElement;
    button.click();
    hostFixture.detectChanges();

    expect(hostFixture.nativeElement.querySelector('.modal-corpo').textContent).toContain('Conteúdo do modal');
    expect(hostFixture.nativeElement.querySelector('app-modal').classList).toContain('aberto');
  });
});

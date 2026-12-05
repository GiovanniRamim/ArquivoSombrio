import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { SongCurrentTimeDirective } from './song-current-time.directive';
import { SongTotalTimeDirective } from './song-total-time.directive';

@Component({
  standalone: true,
  imports: [SongCurrentTimeDirective, SongTotalTimeDirective],
  template: '<span songCurrentTime></span><span songTotalTime></span>',
})
class SongTimeHostComponent {}

describe('Song time directives', () => {
  let fixture: ComponentFixture<SongTimeHostComponent>;
  const currentTime = signal(0);
  const duration = signal(0);

  beforeEach(async () => {
    currentTime.set(0);
    duration.set(0);

    await TestBed.configureTestingModule({
      imports: [SongTimeHostComponent],
      providers: [{
        provide: PlayerService,
        useValue: { currentTime, duration },
      }],
    }).compileComponents();

    fixture = TestBed.createComponent(SongTimeHostComponent);
    fixture.detectChanges();
  });

  it('displays and updates the elapsed and total times', () => {
    const times = fixture.nativeElement.querySelectorAll('span');

    expect(times[0].textContent).toBe('0:00');
    expect(times[1].textContent).toBe('0:00');

    currentTime.set(185);
    duration.set(245);
    fixture.detectChanges();

    expect(times[0].textContent).toBe('3:05');
    expect(times[1].textContent).toBe('4:05');
  });
});

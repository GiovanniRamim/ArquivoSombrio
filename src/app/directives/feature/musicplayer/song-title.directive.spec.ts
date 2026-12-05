import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MusicaPlayer } from '../../../models/musica-player.model';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { SongTitleDirective } from './song-title.directive';

@Component({
  standalone: true,
  imports: [SongTitleDirective],
  template: '<strong song-title></strong>',
})
class TestHostComponent {}

describe('SongTitleDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  const current = signal<MusicaPlayer | null>(null);
  const duration = signal(0);

  beforeEach(async () => {
    current.set(null);
    duration.set(0);

    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [{
        provide: PlayerService,
        useValue: { current, duration },
      }],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  it('shows the empty-player label when there is no current song', () => {
    expect(fixture.nativeElement.querySelector('strong').textContent).toBe('Nenhuma música');
  });

  it('updates with artist, title, and formatted duration of the current song', () => {
    current.set({
      id: 'song-id',
      artista: 'Artista',
      titulo: 'Minha música',
      link: 'https://youtu.be/song-id',
    });
    duration.set(185);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('strong').textContent)
      .toBe('Artista - Minha música (3:05)');
  });
});

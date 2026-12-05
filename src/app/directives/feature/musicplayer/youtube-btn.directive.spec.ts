import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MusicaPlayer } from '../../../models/musica-player.model';
import { PlayerService } from '../../../services/feature/musicPlayer/player.service';
import { WmpButtonComponent } from '../../../ui/components/button/button.component';
import { YoutubeBtnDirective } from './youtube-btn.directive';

@Component({
  standalone: true,
  imports: [WmpButtonComponent, YoutubeBtnDirective],
  template: '<arq-button youtube-btn></arq-button>',
})
class YoutubeBtnHostComponent {}

describe('YoutubeBtnDirective', () => {
  let fixture: ComponentFixture<YoutubeBtnHostComponent>;
  let init: jasmine.Spy;
  let setVideoSize: jasmine.Spy;

  beforeEach(async () => {
    init = jasmine.createSpy('init').and.resolveTo();
    setVideoSize = jasmine.createSpy('setVideoSize');

    await TestBed.configureTestingModule({
      imports: [YoutubeBtnHostComponent],
      providers: [{
        provide: PlayerService,
        useValue: {
          current: signal<MusicaPlayer | null>({
            id: 'song-id',
            titulo: 'Música atual',
            link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          }),
          init,
          setVideoSize,
        },
      }],
    }).compileComponents();

    fixture = TestBed.createComponent(YoutubeBtnHostComponent);
    fixture.detectChanges();
  });

  it('lets arq-button open its video modal and initialize the player', () => {
    const button = fixture.nativeElement.querySelector('.arq-button') as HTMLButtonElement;
    const modal = fixture.nativeElement.querySelector('app-modal') as HTMLElement;

    expect(init).toHaveBeenCalledWith('yt-player');

    button.click();
    fixture.detectChanges();

    expect(modal.classList).toContain('aberto');
    expect(modal.querySelector('.yt-box')).not.toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(setVideoSize).toHaveBeenCalled();
  });

  it('resizes the player only while the video modal is open', () => {
    window.dispatchEvent(new Event('resize'));
    expect(setVideoSize).not.toHaveBeenCalled();

    const button = fixture.nativeElement.querySelector('.arq-button') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    window.dispatchEvent(new Event('resize'));

    expect(setVideoSize).toHaveBeenCalledTimes(2);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { YoutuberVideoPlayerComponent } from './youtuber-video-player.component';

describe('YoutuberVideoPlayerComponent', () => {
  let component: YoutuberVideoPlayerComponent;
  let fixture: ComponentFixture<YoutuberVideoPlayerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [YoutuberVideoPlayerComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(YoutuberVideoPlayerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

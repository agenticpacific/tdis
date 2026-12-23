import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { App } from './app';
import { TDIS_ICONS } from './app.config';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideNzIcons(TDIS_ICONS)],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain(
      'Titles & Deeds Information System',
    );
    expect(
      Array.from(compiled.querySelectorAll('nav[aria-label="Main Navigation"] a')).map((link) =>
        link.querySelector('span:last-child')?.textContent?.trim(),
      ),
    ).toEqual([
      'Dashboard',
      'Map Explorer',
      'Title Register',
      'New Lodgement',
      'Workflow Queue',
      'Searches',
      'Other Registers',
      'Digitisation',
      'Audit Trail',
    ]);
  });
});

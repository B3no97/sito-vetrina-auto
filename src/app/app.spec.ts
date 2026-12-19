import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render header, main content and footer', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('nz-header')).toBeTruthy();
    expect(el.querySelector('#main-content')).toBeTruthy();
    expect(el.querySelector('nz-footer')?.textContent).toContain('M&C AUTO SNC');
  });

  it('should link to the privacy page from the footer, without banner while analytics are off', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('nz-footer a[href="/privacy"]')?.textContent).toContain('Privacy e cookie');
    expect(el.querySelector('.cookie-banner')).toBeNull();
    expect(el.querySelector('.link-button')).toBeNull();
  });

  it('should link the logo to the home page', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('.logo a') as HTMLAnchorElement;

    expect(link.getAttribute('href')).toBe('/home');
  });
});

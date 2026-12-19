import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ConsentService } from '../../services/consent.service';
import { CookieBannerComponent } from './cookie-banner';

describe('CookieBannerComponent', () => {
  function crea(idGa: string) {
    localStorage.clear();
    environment.gaMeasurementId = idGa;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [CookieBannerComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(CookieBannerComponent);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => {
    localStorage.clear();
    environment.gaMeasurementId = '';
  });

  it('is not rendered when analytics are not configured', () => {
    const el: HTMLElement = crea('').nativeElement;
    expect(el.querySelector('.cookie-banner')).toBeNull();
  });

  it('offers Accept and Reject with the same look, plus a link to the policy', () => {
    const el: HTMLElement = crea('G-TEST123456').nativeElement;
    const bottoni = Array.from(el.querySelectorAll<HTMLButtonElement>('.cookie-btn'));

    expect(bottoni.map(b => b.textContent?.trim())).toEqual(['Rifiuta', 'Accetta']);
    expect(el.querySelector('a[href="/privacy#cookie"]')).toBeTruthy();
  });

  it('closes on Accept, on Reject and on the X, which counts as a refusal', () => {
    for (const [selettore, atteso] of [['.cookie-btn:last-of-type', 'granted'], ['.cookie-btn:first-of-type', 'denied'], ['.cookie-chiudi', 'denied']]) {
      const fixture = crea('G-TEST123456');
      fixture.nativeElement.querySelector(selettore).click();
      fixture.detectChanges();

      expect(TestBed.inject(ConsentService).scelta()).toBe(atteso as 'granted' | 'denied');
      expect(fixture.nativeElement.querySelector('.cookie-banner')).toBeNull();
    }
  });
});

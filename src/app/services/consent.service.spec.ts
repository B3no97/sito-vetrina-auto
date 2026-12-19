import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { AnalyticsService } from './analytics.service';
import { ConsentService, idMisurazioneValido } from './consent.service';

const ID = 'G-TEST123456';
const CHIAVE = 'mc-auto-cookie-consent';
type W = Window & { dataLayer?: unknown[]; [k: string]: unknown };
const w = () => window as unknown as W;

function nuovoConsenso(): ConsentService {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  return TestBed.inject(ConsentService);
}

function pulisci() {
  localStorage.clear();
  document.head.querySelectorAll('script[src*="googletagmanager"]').forEach(s => s.remove());
  delete w().dataLayer;
  delete w()[`ga-disable-${ID}`];
  environment.gaMeasurementId = '';
}

describe('ConsentService', () => {
  beforeEach(pulisci);
  afterEach(pulisci);

  it('validates the GA4 measurement id', () => {
    expect(idMisurazioneValido('G-ABC1234567')).toBeTrue();
    expect(idMisurazioneValido('')).toBeFalse();
    expect(idMisurazioneValido('UA-12345-1')).toBeFalse();
    expect(idMisurazioneValido('G-1"><script>')).toBeFalse();
  });

  it('shows no banner when analytics are not configured', () => {
    const c = nuovoConsenso();
    expect(c.analyticsConfigurato).toBeFalse();
    expect(c.bannerVisibile()).toBeFalse();
    c.riapri();
    expect(c.bannerVisibile()).toBeFalse();
  });

  it('shows the banner until the user chooses, and remembers the choice', () => {
    environment.gaMeasurementId = ID;
    const c = nuovoConsenso();
    expect(c.bannerVisibile()).toBeTrue();
    expect(c.scelta()).toBeNull();

    c.accetta();
    expect(c.scelta()).toBe('granted');
    expect(c.bannerVisibile()).toBeFalse();

    const dopoRicarica = nuovoConsenso();
    expect(dopoRicarica.scelta()).toBe('granted');
    expect(dopoRicarica.bannerVisibile()).toBeFalse();
  });

  it('remembers a refusal too', () => {
    environment.gaMeasurementId = ID;
    nuovoConsenso().rifiuta();

    const dopoRicarica = nuovoConsenso();
    expect(dopoRicarica.scelta()).toBe('denied');
    expect(dopoRicarica.bannerVisibile()).toBeFalse();
  });

  it('asks again after 6 months, not before', () => {
    environment.gaMeasurementId = ID;
    const mesiFa = (n: number) => {
      const d = new Date();
      d.setMonth(d.getMonth() - n);
      return d.toISOString();
    };

    localStorage.setItem(CHIAVE, JSON.stringify({ scelta: 'denied', data: mesiFa(5) }));
    expect(nuovoConsenso().bannerVisibile()).toBeFalse();

    localStorage.setItem(CHIAVE, JSON.stringify({ scelta: 'denied', data: mesiFa(7) }));
    const scaduta = nuovoConsenso();
    expect(scaduta.scelta()).toBeNull();
    expect(scaduta.bannerVisibile()).toBeTrue();
  });

  it('ignores a corrupted stored choice', () => {
    environment.gaMeasurementId = ID;
    localStorage.setItem(CHIAVE, '{non json');
    expect(nuovoConsenso().bannerVisibile()).toBeTrue();

    localStorage.setItem(CHIAVE, JSON.stringify({ scelta: 'forse', data: new Date().toISOString() }));
    expect(nuovoConsenso().bannerVisibile()).toBeTrue();
  });

  it('lets the user reopen the banner to change their mind', () => {
    environment.gaMeasurementId = ID;
    const c = nuovoConsenso();
    c.rifiuta();
    c.riapri();
    expect(c.bannerVisibile()).toBeTrue();
    c.accetta();
    expect(c.scelta()).toBe('granted');
  });
});

describe('AnalyticsService', () => {
  const gtagScript = () => document.head.querySelector('script[src*="googletagmanager.com/gtag/js"]');
  const eventi = () => (w().dataLayer ?? []).map(e => Array.from(e as ArrayLike<unknown>));

  async function avvia() {
    environment.gaMeasurementId = ID;
    const consenso = nuovoConsenso();
    TestBed.inject(AnalyticsService);
    TestBed.tick();
    return consenso;
  }

  beforeEach(pulisci);
  afterEach(pulisci);

  it('loads nothing before consent', async () => {
    await avvia();
    expect(gtagScript()).toBeNull();
    expect(w().dataLayer).toBeUndefined();
  });

  it('loads nothing when the user refuses', async () => {
    const consenso = await avvia();
    consenso.rifiuta();
    TestBed.tick();
    expect(gtagScript()).toBeNull();
  });

  it('loads Google Analytics only after consent, with ads features off', async () => {
    const consenso = await avvia();
    consenso.accetta();
    TestBed.tick();

    expect(gtagScript()?.getAttribute('src')).toBe(`https://www.googletagmanager.com/gtag/js?id=${ID}`);
    const config = eventi().find(e => e[0] === 'config');
    expect(config?.[1]).toBe(ID);
    expect(config?.[2]).toEqual(jasmine.objectContaining({
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    }));
  });

  it('does not load anything when analytics are not configured', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.inject(AnalyticsService);
    TestBed.tick();
    expect(gtagScript()).toBeNull();
  });

  it('stops collecting when consent is withdrawn', async () => {
    const consenso = await avvia();
    consenso.accetta();
    TestBed.tick();
    expect(w()[`ga-disable-${ID}`]).toBeFalse();

    consenso.rifiuta();
    TestBed.tick();
    expect(w()[`ga-disable-${ID}`]).toBeTrue();
  });
});

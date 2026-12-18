import { TestBed } from '@angular/core/testing';
import { SeoService } from './seo.service';

describe('SeoService', () => {
  let service: SeoService;

  beforeEach(() => {
    service = TestBed.inject(SeoService);
  });

  it('sets one canonical link and reuses it on the next call', () => {
    service.imposta({ title: 'A', description: 'a', path: '/home' });
    service.imposta({ title: 'B', description: 'b', path: '/home/auto/1' });

    const links = document.head.querySelectorAll('link[rel="canonical"]');
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('href')).toBe('https://mc-auto.it/home/auto/1');
  });

  it('removes robots and JSON-LD when the next page does not set them', () => {
    service.imposta({ title: 'A', description: 'a', path: '/x', robots: 'noindex', jsonLd: { '@type': 'Car' } });
    expect(document.querySelector('meta[name="robots"]')).not.toBeNull();
    expect(document.getElementById('seo-json-ld')).not.toBeNull();

    service.imposta({ title: 'B', description: 'b', path: '/home' });
    expect(document.querySelector('meta[name="robots"]')).toBeNull();
    expect(document.getElementById('seo-json-ld')).toBeNull();
  });

  it('escapes "<" in JSON-LD so inventory text cannot close the script tag', () => {
    service.imposta({ title: 'A', description: 'a', path: '/x', jsonLd: { description: '</script><b>' } });

    expect(document.getElementById('seo-json-ld')!.textContent).not.toContain('</script>');
  });
});

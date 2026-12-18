import { Injectable } from '@angular/core';

export interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'origin'; // Supabase accetta SOLO 'origin' come valore esplicito
  resize?: 'cover' | 'contain' | 'fill';
}

@Injectable({
  providedIn: 'root'
})
export class ImageOptimizationService {

  private readonly DEFAULT_QUALITY = 70;
  private readonly THUMBNAIL_QUALITY = 65;
  private readonly CAROUSEL_QUALITY = 75;

  /**
   * Trasforma URL di Supabase Storage con parametri di ottimizzazione.
   * NOTA: il parametro `format` accetta solo 'origin' — la conversione
   * WebP/AVIF avviene automaticamente tramite l'header Accept del browser.
   */
  optimizeImage(url: string, options: ImageTransformOptions = {}): string {
    if (!url || url.includes('placeholder')) {
      return url;
    }

    const defaults: ImageTransformOptions = {
      quality: this.DEFAULT_QUALITY,
      resize: 'cover'
    };

    const config = { ...defaults, ...options };

    try {
      const urlObj = new URL(url);

      // Pulisce tutti i parametri esistenti per evitare conflitti
      urlObj.search = '';

      if (config.width)   urlObj.searchParams.set('width',   config.width.toString());
      if (config.height)  urlObj.searchParams.set('height',  config.height.toString());
      if (config.quality) urlObj.searchParams.set('quality', config.quality.toString());
      if (config.resize)  urlObj.searchParams.set('resize',  config.resize);

      // Passa 'format' solo se esplicitamente richiesto come 'origin'
      if (config.format === 'origin') {
        urlObj.searchParams.set('format', 'origin');
      }

      return urlObj.toString();

    } catch (error) {
      console.error('❌ Errore ottimizzazione immagine:', error);
      return url;
    }
  }

  /**
   * Ottimizzazione per thumbnail (card lista auto).
   * Target: 50–150KB per immagine.
   */
  getThumbnail(url: string): string {
    return this.optimizeImage(url, {
      width: 600,
      height: 400,
      quality: this.THUMBNAIL_QUALITY,
      resize: 'cover'
    });
  }

  /**
   * Ottimizzazione per immagine carousel desktop.
   * Target: 150–300KB per immagine.
   */
  getCarouselImage(url: string): string {
    return this.optimizeImage(url, {
      width: 1000,
      height: 667,
      quality: this.CAROUSEL_QUALITY,
      resize: 'contain'
    });
  }

  /**
   * Ottimizzazione per immagine carousel mobile.
   * Target: 80–150KB per immagine.
   */
  getCarouselImageMobile(url: string): string {
    return this.optimizeImage(url, {
      width: 600,
      height: 400,
      quality: 70,
      resize: 'contain'
    });
  }

  /**
   * Genera srcset ottimizzato per responsive images.
   */
  generateSrcSet(url: string, type: 'thumbnail' | 'carousel' = 'thumbnail'): string {
    if (type === 'thumbnail') {
      return [
        { width: 400, quality: 65 },
        { width: 600, quality: 65 },
        { width: 800, quality: 70 }
      ]
        .map(config => {
          const optimizedUrl = this.optimizeImage(url, {
            width: config.width,
            quality: config.quality,
            resize: 'cover'
          });
          return `${optimizedUrl} ${config.width}w`;
        })
        .join(', ');
    } else {
      return [
        { width: 600,  quality: 70 },
        { width: 800,  quality: 72 },
        { width: 1000, quality: 75 },
        { width: 1200, quality: 75 }
      ]
        .map(config => {
          const optimizedUrl = this.optimizeImage(url, {
            width: config.width,
            quality: config.quality,
            resize: 'contain'
          });
          return `${optimizedUrl} ${config.width}w`;
        })
        .join(', ');
    }
  }

  /**
   * Preload immagine critica con priorità.
   */
  preloadImage(url: string, priority: 'high' | 'low' = 'high'): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();

      if (priority === 'high') {
        img.fetchPriority = 'high';
      }

      img.onload = () => resolve();
      img.onerror = reject;
      img.src = url;
    });
  }

  /**
   * Lazy load immagini con Intersection Observer.
   */
  setupLazyLoading(
    imageElements: HTMLImageElement[],
    rootMargin: string = '100px'
  ): IntersectionObserver {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement;
          const dataSrc = img.getAttribute('data-src');

          if (dataSrc) {
            img.src = dataSrc;
            img.classList.add('loaded');
            observer.unobserve(img);
          }
        }
      });
    }, {
      rootMargin,
      threshold: 0.01
    });

    imageElements.forEach(img => imageObserver.observe(img));

    return imageObserver;
  }

  /**
   * Calcola la dimensione ottimale in base al viewport e al devicePixelRatio.
   */
  getOptimalSize(containerWidth: number, devicePixelRatio: number = window.devicePixelRatio): number {
    const targetWidth = containerWidth * devicePixelRatio;
    const standardSizes = [400, 600, 800, 1000, 1200, 1600];

    return standardSizes.find(size => size >= targetWidth) || 1600;
  }

  /**
   * Controlla quale formato immagine è supportato dal browser.
   * Da usare solo per logica applicativa, NON come valore del param `format`
   * nelle chiamate a Supabase (che gestirebbe la conversione automaticamente).
   */
  async getSupportedFormat(): Promise<'avif' | 'webp' | 'jpg'> {
    if (await this.checkImageFormat('avif')) {
      return 'avif';
    }

    if (await this.checkImageFormat('webp')) {
      return 'webp';
    }

    return 'jpg';
  }

  private checkImageFormat(format: 'avif' | 'webp'): Promise<boolean> {
    return new Promise((resolve) => {
      const img = new Image();

      img.onload = () => resolve(img.width > 0 && img.height > 0);
      img.onerror = () => resolve(false);

      if (format === 'avif') {
        img.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
      } else {
        img.src = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
      }
    });
  }

  /**
   * Restituisce la qualità ottimale in base alla velocità della connessione.
   */
  getQualityByConnection(): number {
    // @ts-ignore - Network Information API
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

    if (!connection) {
      return this.DEFAULT_QUALITY;
    }

    if (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g') {
      return 50;
    }

    if (connection.effectiveType === '3g') {
      return 60;
    }

    if (connection.saveData) {
      return 55;
    }

    return this.DEFAULT_QUALITY;
  }

  /**
   * Genera i query params per un placeholder ultra piccolo (blur-up).
   */
  generatePlaceholder(width: number = 40, quality: number = 20): string {
    return `?width=${width}&quality=${quality}`;
  }
}
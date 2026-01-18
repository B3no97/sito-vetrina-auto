import { Injectable } from '@angular/core';

export interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpg' | 'png';
  resize?: 'cover' | 'contain' | 'fill';
}

@Injectable({
  providedIn: 'root'
})
export class ImageOptimizationService {
  
  /**
   * Trasforma URL di Supabase Storage con parametri di ottimizzazione
   * Supabase supporta trasformazioni on-the-fly via query parameters
   */
  optimizeImage(url: string, options: ImageTransformOptions = {}): string {
    if (!url || url.includes('placeholder')) {
      return url;
    }

    // Configurazione default
    const defaults: ImageTransformOptions = {
      quality: 80,
      format: 'webp',
      resize: 'cover'
    };

    const config = { ...defaults, ...options };
    
    try {
      const urlObj = new URL(url);
      
      // Parametri per Supabase Image Transformation
      // Docs: https://supabase.com/docs/guides/storage/serving/image-transformations
      
      if (config.width) {
        urlObj.searchParams.set('width', config.width.toString());
      }
      
      if (config.height) {
        urlObj.searchParams.set('height', config.height.toString());
      }
      
      if (config.quality) {
        urlObj.searchParams.set('quality', config.quality.toString());
      }
      
      if (config.format) {
        urlObj.searchParams.set('format', config.format);
      }
      
      if (config.resize) {
        urlObj.searchParams.set('resize', config.resize);
      }

      return urlObj.toString();
      
    } catch (error) {
      console.error('❌ Errore ottimizzazione immagine:', error);
      return url;
    }
  }

  /**
   * Ottimizzazione per thumbnail (card lista auto)
   */
  getThumbnail(url: string): string {
    return this.optimizeImage(url, {
      width: 800,
      height: 533, // ratio 3:2
      quality: 75,
      format: 'webp',
      resize: 'cover'
    });
  }

  /**
   * Ottimizzazione per immagine carousel desktop
   */
  getCarouselImage(url: string): string {
    return this.optimizeImage(url, {
      width: 1200,
      height: 800,
      quality: 85,
      format: 'webp',
      resize: 'contain'
    });
  }

  /**
   * Ottimizzazione per immagine carousel mobile
   */
  getCarouselImageMobile(url: string): string {
    return this.optimizeImage(url, {
      width: 800,
      height: 533,
      quality: 80,
      format: 'webp',
      resize: 'contain'
    });
  }

  /**
   * Genera set di srcset per responsive images
   */
  generateSrcSet(url: string, sizes: number[]): string {
    return sizes
      .map(size => {
        const optimizedUrl = this.optimizeImage(url, {
          width: size,
          quality: 80,
          format: 'webp',
          resize: 'cover'
        });
        return `${optimizedUrl} ${size}w`;
      })
      .join(', ');
  }

  /**
   * Preload immagine critica
   */
  preloadImage(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = reject;
      img.src = url;
    });
  }

  /**
   * Lazy load immagini con Intersection Observer
   */
  setupLazyLoading(imageElements: HTMLImageElement[]): void {
    if ('IntersectionObserver' in window) {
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
        rootMargin: '50px' // Inizia a caricare 50px prima che entri nel viewport
      });

      imageElements.forEach(img => imageObserver.observe(img));
    } else {
      // Fallback per browser che non supportano IntersectionObserver
      imageElements.forEach(img => {
        const dataSrc = img.getAttribute('data-src');
        if (dataSrc) {
          img.src = dataSrc;
          img.classList.add('loaded');
        }
      });
    }
  }
}
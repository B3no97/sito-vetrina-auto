import { Injectable } from '@angular/core';

export interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpg' | 'png' | 'avif';
  resize?: 'cover' | 'contain' | 'fill';
}

@Injectable({
  providedIn: 'root'
})
export class ImageOptimizationService {
  
  // ✅ Configurazione ottimizzata per ridurre banda
  private readonly DEFAULT_QUALITY = 70; // Ridotto da 80 a 70
  private readonly THUMBNAIL_QUALITY = 65; // Ridotto da 75 a 65
  private readonly CAROUSEL_QUALITY = 75; // Ridotto da 85 a 75
  
  /**
   * Trasforma URL di Supabase Storage con parametri di ottimizzazione
   * Supabase supporta trasformazioni on-the-fly via query parameters
   */
  optimizeImage(url: string, options: ImageTransformOptions = {}): string {
    if (!url || url.includes('placeholder')) {
      return url;
    }

    // Configurazione default più aggressiva
    /*const defaults: ImageTransformOptions = {
      quality: this.DEFAULT_QUALITY,
      format: 'webp',
      resize: 'cover'
    };*/

    const defaults: ImageTransformOptions = {
      quality: this.DEFAULT_QUALITY,
      resize: 'cover'
    };

    const config = { ...defaults, ...options };
    
    try {
      const urlObj = new URL(url);
      
      // ✅ IMPORTANTE: Rimuovi parametri esistenti per evitare conflitti
      urlObj.search = '';
      
      // Parametri per Supabase Image Transformation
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
   * ✅ Ottimizzazione AGGRESSIVA per thumbnail (card lista auto)
   * Target: 50-150KB per immagine
   */
  getThumbnail(url: string): string {
    return this.optimizeImage(url, {
      width: 600,  // Ridotto da 800 a 600
      height: 400, // Ridotto da 533 a 400
      quality: this.THUMBNAIL_QUALITY,
      format: 'webp',
      resize: 'cover'
    });
  }

  /**
   * ✅ Ottimizzazione per immagine carousel desktop
   * Target: 150-300KB per immagine
   */
  getCarouselImage(url: string): string {
    return this.optimizeImage(url, {
      width: 1000,  // Ridotto da 1200 a 1000
      height: 667,  // Ridotto da 800 a 667
      quality: this.CAROUSEL_QUALITY,
      format: 'webp',
      resize: 'contain'
    });
  }

  /**
   * ✅ Ottimizzazione per immagine carousel mobile
   * Target: 80-150KB per immagine
   */
  getCarouselImageMobile(url: string): string {
    return this.optimizeImage(url, {
      width: 600,   // Ridotto da 800 a 600
      height: 400,  // Ridotto da 533 a 400
      quality: 70,  // Ridotto da 80 a 70
      format: 'webp',
      resize: 'contain'
    });
  }

  /**
   * ✅ Genera set di srcset ottimizzato per responsive images
   * Usa dimensioni progressive più intelligenti
   */
  generateSrcSet(url: string, type: 'thumbnail' | 'carousel' = 'thumbnail'): string {
    if (type === 'thumbnail') {
      // Per card lista: 3 breakpoint sufficienti
      return [
        { width: 400, quality: 65 },   // Mobile small
        { width: 600, quality: 65 },   // Mobile/Tablet
        { width: 800, quality: 70 }    // Desktop
      ]
        .map(config => {
          const optimizedUrl = this.optimizeImage(url, {
            width: config.width,
            quality: config.quality,
            format: 'webp',
            resize: 'cover'
          });
          return `${optimizedUrl} ${config.width}w`;
        })
        .join(', ');
    } else {
      // Per carousel: 4 breakpoint
      return [
        { width: 600, quality: 70 },   // Mobile
        { width: 800, quality: 72 },   // Tablet
        { width: 1000, quality: 75 },  // Desktop
        { width: 1200, quality: 75 }   // Large desktop
      ]
        .map(config => {
          const optimizedUrl = this.optimizeImage(url, {
            width: config.width,
            quality: config.quality,
            format: 'webp',
            resize: 'contain'
          });
          return `${optimizedUrl} ${config.width}w`;
        })
        .join(', ');
    }
  }

  /**
   * Preload immagine critica con priorità
   */
  preloadImage(url: string, priority: 'high' | 'low' = 'high'): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      // ✅ Fetch priority hint
      if (priority === 'high') {
        img.fetchPriority = 'high';
      }
      
      img.onload = () => resolve();
      img.onerror = reject;
      img.src = url;
    });
  }

  /**
   * ✅ Lazy load immagini con Intersection Observer ottimizzato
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
      rootMargin, // Distanza prima che entri nel viewport
      threshold: 0.01 // Inizia appena visibile
    });

    imageElements.forEach(img => imageObserver.observe(img));
    
    return imageObserver;
  }

  /**
   * ✅ Calcola dimensione ottimale in base al viewport
   */
  getOptimalSize(containerWidth: number, devicePixelRatio: number = window.devicePixelRatio): number {
    // Arrotonda alla dimensione standard più vicina
    const targetWidth = containerWidth * devicePixelRatio;
    const standardSizes = [400, 600, 800, 1000, 1200, 1600];
    
    return standardSizes.find(size => size >= targetWidth) || 1600;
  }

  /**
   * ✅ Controlla se il browser supporta WebP/AVIF
   */
  async getSupportedFormat(): Promise<'avif' | 'webp' | 'jpg'> {
    // Check AVIF support
    if (await this.checkImageFormat('avif')) {
      return 'avif';
    }
    
    // Check WebP support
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
   * ✅ Ottimizza automaticamente in base alla connessione
   */
  getQualityByConnection(): number {
    // @ts-ignore - Network Information API
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    
    if (!connection) {
      return this.DEFAULT_QUALITY;
    }

    // ✅ Riduci qualità su connessioni lente
    if (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g') {
      return 50; // Qualità minima
    }
    
    if (connection.effectiveType === '3g') {
      return 60; // Qualità ridotta
    }
    
    if (connection.saveData) {
      return 55; // Modalità risparmio dati
    }
    
    return this.DEFAULT_QUALITY;
  }

  /**
   * ✅ Genera placeholder blur-hash style
   */
  generatePlaceholder(width: number = 40, quality: number = 20): string {
    // Genera URL per placeholder ultra piccolo (blur-up)
    return `?width=${width}&quality=${quality}&format=webp`;
  }
}
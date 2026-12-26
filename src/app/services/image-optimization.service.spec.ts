import { ImageOptimizationService } from './image-optimization.service';

describe('ImageOptimizationService storage compatibility', () => {
  const service = new ImageOptimizationService();

  it('keeps R2 public URLs unchanged instead of adding Supabase transformation parameters', () => {
    const url = 'https://images.example.test/auto-vetrina/12-fiat-panda-2018/12345_0.jpg';
    expect(service.optimizeImage(url, { width: 600, quality: 65 })).toBe(url);
    expect(service.generateSrcSet(url, 'thumbnail')).toBe(url + ' 1x');
  });

  it('continues applying transformations to legacy Supabase Storage URLs', () => {
    const url = 'https://project.supabase.co/storage/v1/object/public/auto-images/auto-vetrina/12-fiat/12345_0.jpg';
    const optimized = service.optimizeImage(url, { width: 600, quality: 65 });
    const parsed = new URL(optimized);
    expect(parsed.searchParams.get('width')).toBe('600');
    expect(parsed.searchParams.get('quality')).toBe('65');
  });
});

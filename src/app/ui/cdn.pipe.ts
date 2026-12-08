import { Pipe, PipeTransform } from '@angular/core';
import { cdn } from '../../shared/cdn';

/** `'/images/x.jpg' | cdn: 800` -> Cloudinary URL (WebP/AVIF, compressed, max 800px wide), or the path unchanged. */
@Pipe({ name: 'cdn' })
export class CdnPipe implements PipeTransform {
  transform(src: string, width?: number): string {
    return cdn(src, width);
  }
}

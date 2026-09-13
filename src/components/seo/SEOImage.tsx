/**
 * SEO-Optimized Image Component
 * Ensures all images have proper alt text, lazy loading, and responsive sizing
 */

import Image from 'next/image'
import { ReactNode } from 'react'

interface SEOImageProps {
  src: string
  alt: string
  title?: string
  width: number
  height: number
  priority?: boolean
  className?: string
  quality?: number
  placeholder?: 'blur' | 'empty'
  blurDataURL?: string
  sizes?: string
}

/**
 * SEO-optimized image component
 * - Always includes descriptive alt text with keywords
 * - Uses Next.js Image for automatic optimization
 * - Lazy loads below-fold images
 * - Properly sized for responsive design
 */
export function SEOImage({
  src,
  alt,
  title,
  width,
  height,
  priority = false,
  className,
  quality = 75,
  placeholder = 'empty',
  blurDataURL,
  sizes,
}: SEOImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      title={title || alt}
      width={width}
      height={height}
      priority={priority}
      className={className}
      quality={quality}
      placeholder={placeholder}
      blurDataURL={blurDataURL}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
    />
  )
}

/**
 * Preload critical images (LCP: Largest Contentful Paint)
 * Used for hero images and other above-fold visuals
 */
export function PreloadImage({
  src,
  alt,
  imagesrcset,
  imagesizes,
}: {
  src: string
  alt: string
  imagesrcset?: string
  imagesizes?: string
}) {
  return (
    <link
      rel="preload"
      as="image"
      href={src}
      imageSrcSet={imagesrcset}
      imageSizes={imagesizes}
    />
  )
}

/**
 * Image gallery component with SEO alt text
 * Each image should have keywords naturally included in alt text
 */
interface ImageGalleryItem {
  src: string
  alt: string
  title?: string
  width: number
  height: number
}

export function SEOImageGallery({
  images,
  className,
}: {
  images: ImageGalleryItem[]
  className?: string
}) {
  return (
    <div className={`grid gap-4 ${className}`}>
      {images.map((image, index) => (
        <SEOImage
          key={index}
          src={image.src}
          alt={image.alt}
          title={image.title}
          width={image.width}
          height={image.height}
          quality={80}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      ))}
    </div>
  )
}

/**
 * SEO Metadata Generator
 * Utility functions to generate consistent, optimized metadata for different pages
 */

import { Metadata } from 'next'

interface SEOMetadataOptions {
  title: string
  description: string
  keywords?: string[]
  image?: string
  url?: string
  type?: 'website' | 'article' | 'profile'
  publishedDate?: Date
  modifiedDate?: Date
  author?: string
  canonicalUrl?: string
}

/**
 * Generate SEO metadata for any page
 * Includes Open Graph, Twitter, and standard meta tags
 */
export function generateSEOMetadata(
  options: SEOMetadataOptions,
): Metadata {
  const {
    title,
    description,
    keywords = [],
    image = '/iut-logo.svg',
    url = 'https://ipe24.syedsystems.dev',
    type = 'website',
    publishedDate,
    modifiedDate,
    author,
    canonicalUrl = url,
  } = options

  // Add generic SEO keywords that apply to all pages
  const defaultKeywords = ['IPE-24', 'IPE', 'IUT', 'class portal', 'academic management']
  const allKeywords = Array.from(new Set([...defaultKeywords, ...keywords]))

  return {
    metadataBase: new URL('https://ipe24.syedsystems.dev'),
    title: `${title} | IPE-24 Classroom`,
    description,
    keywords: allKeywords,
    authors: author ? [{ name: author }] : undefined,
    openGraph: {
      type,
      url,
      title: `${title} - IPE-24 Classroom`,
      description,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title,
          type: 'image/svg+xml',
        },
      ],
      ...(publishedDate && { publishedTime: publishedDate }),
      ...(modifiedDate && { modifiedTime: modifiedDate }),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} - IPE-24`,
      description,
      images: [image],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

/**
 * Metadata templates for common page types
 */
export const SEOTemplates = {
  /**
   * Announcements page
   */
  announcements: (): SEOMetadataOptions => ({
    title: 'Announcements',
    description:
      'Latest announcements and updates for IPE-24 batch at Islamic University of Technology. Stay informed about class schedules, important dates, and academic updates.',
    keywords: [
      'announcements',
      'class updates',
      'academic news',
      'IPE-24 batch news',
    ],
    url: 'https://ipe24.syedsystems.dev/announcements',
    canonicalUrl: 'https://ipe24.syedsystems.dev/announcements',
  }),

  /**
   * Routine page
   */
  routine: (): SEOMetadataOptions => ({
    title: 'Class Routine',
    description:
      'IPE-24 class routine and schedule at Islamic University of Technology. View course schedules, classroom locations, and instructor information.',
    keywords: [
      'class routine',
      'schedule',
      'timetable',
      'IPE batch schedule',
      'course schedule',
    ],
    url: 'https://ipe24.syedsystems.dev/routine',
    canonicalUrl: 'https://ipe24.syedsystems.dev/routine',
  }),

  /**
   * Exams page
   */
  exams: (): SEOMetadataOptions => ({
    title: 'Exam Tracker',
    description:
      'IPE-24 exam schedule and countdown. Track upcoming exams, exam dates, results, and preparation materials for Islamic University of Technology courses.',
    keywords: [
      'exam tracker',
      'exam schedule',
      'exam dates',
      'countdown',
      'IPE-24 exams',
    ],
    url: 'https://ipe24.syedsystems.dev/exams',
    canonicalUrl: 'https://ipe24.syedsystems.dev/exams',
  }),

  /**
   * Resources page
   */
  resources: (): SEOMetadataOptions => ({
    title: 'Resources',
    description:
      'Study materials, lecture notes, and academic resources for IPE-24 batch at Islamic University of Technology. Access course materials and reference documents.',
    keywords: [
      'study materials',
      'lecture notes',
      'resources',
      'course materials',
      'IPE academic resources',
    ],
    url: 'https://ipe24.syedsystems.dev/resources',
    canonicalUrl: 'https://ipe24.syedsystems.dev/resources',
  }),

  /**
   * AI Assistant page
   */
  aiAssistant: (): SEOMetadataOptions => ({
    title: 'AI Assistant',
    description:
      'Interactive AI chatbot assistant for IPE-24 batch. Get help with course content, academic questions, and study materials using intelligent AI assistance.',
    keywords: [
      'AI assistant',
      'chatbot',
      'study help',
      'academic support',
      'IPE AI tutor',
    ],
    url: 'https://ipe24.syedsystems.dev/ai-assistant',
    canonicalUrl: 'https://ipe24.syedsystems.dev/ai-assistant',
  }),

  /**
   * Study Groups page
   */
  studyGroups: (): SEOMetadataOptions => ({
    title: 'Study Groups',
    description:
      'Join or create study groups with IPE-24 batch members at Islamic University of Technology. Collaborate, share notes, and prepare together.',
    keywords: [
      'study groups',
      'collaborative learning',
      'group study',
      'peer learning',
      'IPE study groups',
    ],
    url: 'https://ipe24.syedsystems.dev/study-groups',
    canonicalUrl: 'https://ipe24.syedsystems.dev/study-groups',
  }),

  /**
   * Polls page
   */
  polls: (): SEOMetadataOptions => ({
    title: 'Polls & Surveys',
    description:
      'Participate in polls and surveys for IPE-24 batch at Islamic University of Technology. Share feedback and opinions on academic and campus matters.',
    keywords: [
      'polls',
      'surveys',
      'voting',
      'feedback',
      'IPE batch polls',
    ],
    url: 'https://ipe24.syedsystems.dev/polls',
    canonicalUrl: 'https://ipe24.syedsystems.dev/polls',
  }),
}

/**
 * Generate article/announcement metadata with optional publication date
 */
export function generateArticleMetadata(
  title: string,
  description: string,
  options?: {
    publishedDate?: Date
    modifiedDate?: Date
    author?: string
    image?: string
  },
): Metadata {
  return generateSEOMetadata({
    title,
    description,
    type: 'article',
    ...options,
  })
}

/**
 * Helper to build internal link with SEO considerations
 */
export function buildSEOLink(path: string, text: string): { href: string; text: string } {
  return {
    href: path,
    text,
  }
}

/**
 * Generate breadcrumb items for SEO
 */
export function generateBreadcrumbs(
  items: Array<{ name: string; path: string }>,
) {
  return items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: `https://ipe24.syedsystems.dev${item.path}`,
  }))
}

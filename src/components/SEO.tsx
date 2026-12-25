import { useEffect } from 'react';
import { formatPageTitle } from '../utils/toolTitle';

interface SEOProps {
  title: string;
  description: string;
  keywords?: string[];
  canonicalUrl?: string;
  schemaMarkup?: object;
  /** Ask search engines not to index this view (404s, private dashboards). */
  noindex?: boolean;
}

export default function SEO({ title, description, keywords, canonicalUrl, schemaMarkup, noindex = false }: SEOProps) {
  useEffect(() => {
    // 1. Update Title
    const formattedTitle = formatPageTitle(title);
    document.title = formattedTitle;

    // 2. Update Meta Description
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', description);

    // 3. Update Meta Keywords
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (keywords && keywords.length > 0) {
      if (!metaKeywords) {
        metaKeywords = document.createElement('meta');
        metaKeywords.setAttribute('name', 'keywords');
        document.head.appendChild(metaKeywords);
      }
      metaKeywords.setAttribute('content', keywords.join(', '));
    } else if (metaKeywords) {
      metaKeywords.setAttribute('content', 'Toolique, Online Tools, Calculators, Developer Utilities');
    }

    // 4. Update Canonical Link
    let linkCanonical = document.querySelector('link[rel="canonical"]');
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.setAttribute('rel', 'canonical');
      document.head.appendChild(linkCanonical);
    }
    
    // Standardize canonical URL to https://www.toolique.in production domain without query params or trailing slashes
    let currentUrl: string;
    if (canonicalUrl) {
      if (canonicalUrl.startsWith('http://') || canonicalUrl.startsWith('https://')) {
        currentUrl = canonicalUrl;
      } else {
        const normalized = canonicalUrl === '/' ? '/' : `/${canonicalUrl.replace(/^\/+|\/+$/g, '')}`;
        currentUrl = `https://www.toolique.in${normalized}`;
      }
    } else {
      const rawPath = window.location.pathname;
      const cleanPath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '');
      currentUrl = `https://www.toolique.in${cleanPath}`;
    }

    linkCanonical.setAttribute('href', currentUrl);

    // 5. Update Open Graph Meta Tags (Dynamic Social Sharing)
    const setMetaProperty = (property: string, content: string) => {
      let meta = document.querySelector(`meta[property="${property}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('property', property);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    setMetaProperty('og:title', formattedTitle);
    setMetaProperty('og:description', description);
    setMetaProperty('og:type', 'website');
    setMetaProperty('og:locale', 'en_IN');
    setMetaProperty('og:url', currentUrl);
    setMetaProperty('og:image', 'https://www.toolique.in/favicon-512x512.png');
    setMetaProperty('og:image:width', '512');
    setMetaProperty('og:image:height', '512');
    setMetaProperty('og:site_name', 'Toolique');

    // 6. Update Twitter Card Meta Tags
    const setMetaName = (name: string, content: string) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', name);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    setMetaName('twitter:card', 'summary_large_image');
    setMetaName('twitter:title', formattedTitle);
    setMetaName('twitter:description', description);
    setMetaName('twitter:url', currentUrl);
    setMetaName('twitter:image', 'https://www.toolique.in/favicon-512x512.png');



    // 7. Robots directive. Indexable views carry no robots meta at all, so a
    //    noindex left behind by a 404 shell or a previous view is removed.
    let metaRobots = document.querySelector('meta[name="robots"]');
    if (noindex) {
      if (!metaRobots) {
        metaRobots = document.createElement('meta');
        metaRobots.setAttribute('name', 'robots');
        document.head.appendChild(metaRobots);
      }
      metaRobots.setAttribute('content', 'noindex, follow');
    } else if (metaRobots && /noindex/i.test(metaRobots.getAttribute('content') || '')) {
      metaRobots.remove();
    }

    // 8. Inject JSON-LD Schema
    const existingScript = document.getElementById('json-ld-schema');
    if (existingScript) {
      existingScript.remove();
    }

    if (schemaMarkup) {
      const script = document.createElement('script');
      script.id = 'json-ld-schema';
      script.type = 'application/ld+json';
      script.innerHTML = JSON.stringify(schemaMarkup);
      document.head.appendChild(script);
    }

    return () => {
      // Clean up injected schema on unmount to prevent duplicate schemas on page switch
      const script = document.getElementById('json-ld-schema');
      if (script) {
        script.remove();
      }
    };
  }, [title, description, keywords, canonicalUrl, schemaMarkup, noindex]);

  return null; // This component handles side-effects and renders nothing in the DOM
}


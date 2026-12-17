import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/partners/dashboard', '/api/'],
        },
        sitemap: 'https://www.a3pallet.com/sitemap.xml',
    }
}

import Link from 'next/link';
import Image from 'next/image';
import { Truck, Linkedin, Instagram, Mail } from 'lucide-react';
import { COMPANY_NAME, LINKEDIN_URL, INSTAGRAM_URL, COMPANY_EMAILS } from '@/lib/constants';

export default function Footer() {
    return (
        <footer className="w-full border-t bg-background">
            <div className="container mx-auto py-10 px-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <Image
                                src="/logo-a3-pallet.png"
                                alt={COMPANY_NAME}
                                width={240}
                                height={80}
                                className="h-16 w-auto object-contain"
                                unoptimized
                            />
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Atlanta-based. Serving the Southeast.
                        </p>
                    </div>

                    <div>
                        <h3 className="font-semibold mb-3">Company</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><Link href="/about">About Us</Link></li>
                            <li><Link href="/pallets">Products</Link></li>
                            <li><Link href="/contact">Contact</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="font-semibold mb-3">Resources</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><Link href="/faq">FAQ</Link></li>
                            <li><Link href="/blog">Blog</Link></li>
                            <li><Link href="/shipping">Shipping & Delivery</Link></li>
                            <li><Link href="/custom">Custom Specs</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="font-semibold mb-3">Contact</h3>
                        <ul className="space-y-3 text-sm text-muted-foreground">
                            <li>
                                <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold text-foreground hover:text-primary transition-colors">
                                    <Linkedin className="h-4 w-4" /> LinkedIn
                                </a>
                                <p className="text-xs mt-1">Message us directly</p>
                            </li>
                            <li>
                                <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold text-foreground hover:text-primary transition-colors">
                                    <Instagram className="h-4 w-4" /> Instagram
                                </a>
                            </li>
                            <li>
                                <a href={`mailto:${COMPANY_EMAILS.SALES}`} className="inline-flex items-center gap-2 hover:text-primary transition-colors">
                                    <Mail className="h-4 w-4" /> {COMPANY_EMAILS.SALES}
                                </a>
                            </li>
                            <li className="text-xs">Atlanta-based. Serving the Southeast.</li>
                            <li className="pt-2">
                                <Link href="/partners" className="text-xs text-muted-foreground/60 hover:text-muted-foreground">
                                    Partner Login
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="font-semibold mb-3 text-foreground">Legal</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
                            <li><Link href="/terms" className="hover:text-primary transition-colors">Terms of Service</Link></li>
                        </ul>
                    </div>
                </div>
                <div className="mt-10 border-t pt-6 text-center text-sm text-muted-foreground">
                    &copy; {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.
                </div>
            </div>
        </footer>
    );
}


import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';
import { SITE_URL } from '@/lib/site-info';
import styles from './page.module.css';

const description =
  'Chaturangveda is an online chess academy for children, founded in Hyderabad by FIDE-rated coach Manoj Reddy Maram. Learn who we are and how we teach.';

export const metadata: Metadata = {
  title: 'About Us — Online Chess Academy for Kids',
  description,
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: { title: 'About Chaturangveda', description, url: `${SITE_URL}/about`, type: 'website' },
};

const aboutSchema = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  name: 'About Chaturangveda',
  url: `${SITE_URL}/about`,
  mainEntity: { '@id': `${SITE_URL}/#organization` },
};

const sections = [
  {
    title: 'Who we are',
    text: 'Chaturangveda is an online chess academy for children, founded in Hyderabad by Manoj Reddy Maram, a FIDE-rated player with over ten years of experience. We have trained more than 2,000 students, who have won over 150 tournaments between them.',
  },
  {
    title: 'How we teach',
    text: 'Classes are live on Zoom. Children learn in groups of at most five, or one-to-one with a coach. Our curriculum has five levels, from learning how the pieces move to preparing for FIDE-rated tournaments.',
    link: { href: '/curriculum', label: 'See the curriculum' },
  },
  {
    title: 'Our coaches',
    text: 'Our team includes FIDE-rated, national-level and state-level players. They teach openings, tactics and endgames, and prepare students for tournaments.',
    link: { href: '/coaches', label: 'Meet the coaches' },
  },
  {
    title: 'Where our students are',
    text: 'We are based in Hyderabad and teach children across India, the USA, the UK, the UAE, Australia, Singapore, New Zealand, the Netherlands and Canada.',
    link: { href: '/contact', label: 'Contact us' },
  },
];

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <JsonLd data={aboutSchema} />
      <Navbar />
      <main className={styles.main}>
        <h1 className={styles.title}>About Chaturangveda</h1>
        {sections.map((s) => (
          <section key={s.title} className={styles.section}>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            {s.link && <Link href={s.link.href}>{s.link.label}</Link>}
          </section>
        ))}
        <Link href="/book-free-trial" className="btn-primary">Book Free Trial</Link>
      </main>
      <Footer />
    </div>
  );
}

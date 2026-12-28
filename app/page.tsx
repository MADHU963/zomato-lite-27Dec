import { redirect } from 'next/navigation';

// TasteBite has one restaurant for now, so its page is the landing page.
export default function Home() {
  redirect('/restaurant/1');
}

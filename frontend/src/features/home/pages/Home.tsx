import Hero from '../components/Hero/Hero';

import Categories from '../components/Categories/Categories';

import FeaturedPerfumes from '../components/FeaturedPerfumes/FeaturedPerfumes';

import CatalogSearch from '../components/CatalogSearch/CatalogSearch';

export default function Home() {
  return (
    <>
      <Hero />

      <Categories />

      <FeaturedPerfumes />

      <CatalogSearch />
    </>
  );
}
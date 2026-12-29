import { occasionPage } from '@/screens/document';

export const dynamicParams = false;
export const generateStaticParams = occasionPage.generateStaticParams;
export const generateMetadata = occasionPage.generateMetadata;
export default occasionPage.Page;

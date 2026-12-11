import { Redirect } from 'expo-router';

import { ComponentGallery } from '@/screens/component-gallery';

/** Developer-only page for reviewing the design system. Hidden in production builds. */
export default function ComponentsRoute() {
  if (!__DEV__) return <Redirect href="/more" />;
  return <ComponentGallery />;
}

import { Redirect } from 'expo-router';
import type { JSX } from 'react';

import { ComponentGallery } from '@/screens/component-gallery';

/** Developer-only page for reviewing the design system. Hidden in production builds. */
export default function ComponentsRoute(): JSX.Element {
  if (!__DEV__) return <Redirect href="/more" />;
  return <ComponentGallery />;
}
